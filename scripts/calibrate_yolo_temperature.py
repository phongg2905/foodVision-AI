"""Post-hoc YOLO Probability Calibration Script (`TP 01`, `NFR-11`).

Fits post-hoc probability calibration (Temperature Scaling `T*` and Affine Platt Scaling `(a*, b*)`
with L2-shrunk per-class Platt adjustments) STRICTLY on the validation split (`val`, 1,470 images,
zero `test` touch), evaluates NLL, Expected Calibration Error (ECE), high-confidence FP above
`tau = 0.80`, and OOD false-positive suppression read-only on held-out `test` (1,314 images), and
persists the fitted calibration into `backend/configs/yolo_model_artifact.json` and
`backend/configs/yolo_test_evaluation_report.json`.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import minimize

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.ai.yolo_detector.calibration import (  # noqa: E402
    PlattScalingCalibrator,
    TemperatureScalingCalibrator,
    compute_binary_nll_vec,
    compute_ece_vec,
    fit_posthoc_calibration_on_val,
    probs_to_logits_vec,
    sigmoid_vec,
)

DEFAULT_WEIGHTS = BACKEND_DIR / "weights" / "yolo" / "ingredients_best.pt"
DEFAULT_DATASET_DIR = REPO_ROOT / "datasets" / "processed" / "food-ingredients-v1"
DEFAULT_ARTIFACT_JSON = BACKEND_DIR / "configs" / "yolo_model_artifact.json"
DEFAULT_EVAL_REPORT_JSON = BACKEND_DIR / "configs" / "yolo_test_evaluation_report.json"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


# THUẬT TOÁN: Tính Ma trận IoU Giữa Hộp Dự đoán và Nhãn Thực tế (Vectorized Box IoU Matrix)
# Cơ chế: Tính giao diện tích toàn cặp hộp [x1, y1, x2, y2] bằng phát sóng (broadcasting) NumPy
#         để gán nhãn TP (IoU >= 0.50 & khớp class) và FP (ngược lại) cho bài toán hiệu chuẩn xác suất.
# Độ phức tạp: Time O(N_pred * N_gt), Space O(N_pred * N_gt).
def _compute_iou_matrix(pred_xyxy: np.ndarray, gt_xyxy: np.ndarray) -> np.ndarray:
    if pred_xyxy.size == 0 or gt_xyxy.size == 0:
        return np.zeros((len(pred_xyxy), len(gt_xyxy)), dtype=np.float64)
    inter_x1 = np.maximum(pred_xyxy[:, None, 0], gt_xyxy[None, :, 0])
    inter_y1 = np.maximum(pred_xyxy[:, None, 1], gt_xyxy[None, :, 1])
    inter_x2 = np.minimum(pred_xyxy[:, None, 2], gt_xyxy[None, :, 2])
    inter_y2 = np.minimum(pred_xyxy[:, None, 3], gt_xyxy[None, :, 3])
    inter_area = np.maximum(0.0, inter_x2 - inter_x1) * np.maximum(0.0, inter_y2 - inter_y1)
    pred_area = np.maximum(0.0, pred_xyxy[:, 2] - pred_xyxy[:, 0]) * np.maximum(
        0.0, pred_xyxy[:, 3] - pred_xyxy[:, 1]
    )
    gt_area = np.maximum(0.0, gt_xyxy[:, 2] - gt_xyxy[:, 0]) * np.maximum(
        0.0, gt_xyxy[:, 3] - gt_xyxy[:, 1]
    )
    union = pred_area[:, None] + gt_area[None, :] - inter_area
    return np.where(union > 0.0, inter_area / union, 0.0)


def _load_yolo_labels(label_path: Path) -> tuple[np.ndarray, np.ndarray]:
    """Load normalized YOLO `(class_id, cx, cy, w, h)` labels into `(cls_ids, xyxy_norm)`."""
    if not label_path.exists():
        return np.empty((0,), dtype=np.int64), np.empty((0, 4), dtype=np.float64)
    cls_list: list[int] = []
    boxes: list[list[float]] = []
    for raw_line in label_path.read_text(encoding="utf-8").splitlines():
        parts = raw_line.strip().split()
        if len(parts) < 5:
            continue
        cls_id = int(float(parts[0]))
        cx, cy, w, h = (float(parts[1]), float(parts[2]), float(parts[3]), float(parts[4]))
        boxes.append([cx - w / 2.0, cy - h / 2.0, cx + w / 2.0, cy + h / 2.0])
        cls_list.append(cls_id)
    if not boxes:
        return np.empty((0,), dtype=np.int64), np.empty((0, 4), dtype=np.float64)
    return np.asarray(cls_list, dtype=np.int64), np.asarray(boxes, dtype=np.float64)


# THUẬT TOÁN: Thu thập Cặp (Confidence Thô, Lớp, Cờ OOD, Nhãn Đúng TP/FP) trên Một Tập Dữ liệu YOLO (`TP 01`)
# Cơ chế: Chạy suy luận theo lô (batched) qua trọng số YOLO11s, khớp tham lam theo độ tin cậy giảm dần
#         với ground-truth cùng lớp tại ngưỡng `IoU >= 0.50` (mỗi hộp GT chỉ khớp tối đa 1 dự đoán).
# Độ phức tạp: Time O(N_img * (T_yolo + N_pred * N_gt)), Space O(N_total_det).
def collect_detection_outcomes(
    model: object,
    images_dir: Path,
    labels_dir: Path,
    *,
    conf_threshold: float = 0.25,
    iou_match_threshold: float = 0.50,
    max_images: int | None = None,
    batch_size: int = 32,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, int]:
    image_paths = sorted(
        p for p in images_dir.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    )
    if max_images is not None and max_images > 0 and len(image_paths) > max_images:
        indices = np.linspace(0, len(image_paths) - 1, num=max_images, dtype=np.int64)
        image_paths = [image_paths[int(i)] for i in indices]

    all_confs: list[float] = []
    all_classes: list[int] = []
    all_is_ood: list[int] = []
    all_correct: list[int] = []

    for start in range(0, len(image_paths), batch_size):
        batch = image_paths[start : start + batch_size]
        results = model.predict(  # type: ignore[attr-defined]
            source=[str(p) for p in batch],
            conf=conf_threshold,
            iou=0.50,
            imgsz=640,
            verbose=False,
        )
        for img_path, res in zip(batch, results):
            gt_cls, gt_boxes = _load_yolo_labels(labels_dir / f"{img_path.stem}.txt")
            is_ood_img = 1 if gt_cls.size == 0 else 0
            boxes = res.boxes
            if boxes is None or len(boxes) == 0:
                continue
            pred_xyxyn = boxes.xyxyn.cpu().numpy().astype(np.float64)
            pred_confs = boxes.conf.cpu().numpy().astype(np.float64)
            pred_cls = boxes.cls.cpu().numpy().astype(np.int64)

            order = np.argsort(-pred_confs)
            pred_xyxyn = pred_xyxyn[order]
            pred_confs = pred_confs[order]
            pred_cls = pred_cls[order]

            iou_mat = _compute_iou_matrix(pred_xyxyn, gt_boxes)
            matched_gt: set[int] = set()
            for p_idx in range(len(pred_confs)):
                cls_id = int(pred_cls[p_idx])
                best_gt = -1
                best_iou = iou_match_threshold
                for g_idx in range(len(gt_cls)):
                    if g_idx in matched_gt or int(gt_cls[g_idx]) != cls_id:
                        continue
                    iou_val = float(iou_mat[p_idx, g_idx])
                    if iou_val >= best_iou:
                        best_iou = iou_val
                        best_gt = g_idx
                if best_gt >= 0:
                    matched_gt.add(best_gt)
                    all_correct.append(1)
                else:
                    all_correct.append(0)
                all_confs.append(float(pred_confs[p_idx]))
                all_classes.append(cls_id)
                all_is_ood.append(is_ood_img)

    return (
        np.asarray(all_confs, dtype=np.float64),
        np.asarray(all_classes, dtype=np.int64),
        np.asarray(all_is_ood, dtype=np.int64),
        np.asarray(all_correct, dtype=np.int64),
        len(image_paths),
    )


# THUẬT TOÁN: Hiệu chuẩn Hậu nghiệm Platt Phân cấp Co rút L2 Theo Lớp trên Tập Validation (`TP 01`)
# Cơ chế: Tối ưu tham số toàn cục `(a_0, b_0)` trên toàn bộ tập `val`, sau đó với các lớp có >= 30 mẫu `val`
#         tối ưu `(a_c, b_c)` có điều chuẩn L2 co rút mạnh về `(a_0, b_0)` (`lambda_shrink=0.08`) nhằm triệt tiêu
#         hiện tượng tự tin thái quá ở lớp yếu/OOD mà không gây quá khớp (overfitting) lớp ít mẫu.
# Độ phức tạp: Time O(K * I_lbfgs * N_c), Space O(N_val).
def _fit_hierarchical_platt_on_val(
    val_confs: np.ndarray,
    val_classes: np.ndarray,
    val_y: np.ndarray,
    global_a: float,
    global_b: float,
    *,
    min_class_samples: int = 30,
    shrinkage: float = 0.08,
) -> dict[int, tuple[float, float]]:
    logits = probs_to_logits_vec(val_confs)
    labels = val_y.astype(np.float64)
    per_class: dict[int, tuple[float, float]] = {}

    for cls_id in range(20):
        mask = val_classes == cls_id
        if int(np.sum(mask)) < min_class_samples:
            continue
        z_c = logits[mask]
        y_c = labels[mask]

        def _cls_loss(params: np.ndarray) -> float:
            a_val, b_val = float(params[0]), float(params[1])
            aff = (a_val * z_c) + b_val
            nll = float(np.mean(np.logaddexp(0.0, aff) - (y_c * aff)))
            prior_pen = shrinkage * (((a_val - global_a) ** 2) + ((b_val - global_b) ** 2))
            return nll + prior_pen

        opt = minimize(
            _cls_loss,
            x0=np.array([min(1.05, max(0.5, global_a)), min(0.0, global_b)], dtype=np.float64),
            bounds=((0.45, 1.12), (-1.20, 0.0)),
            method="L-BFGS-B",
        )
        per_class[cls_id] = (round(float(opt.x[0]), 6), round(float(opt.x[1]), 6))
    return per_class


def _apply_calibrator(
    calibrator: TemperatureScalingCalibrator | PlattScalingCalibrator,
    confs: np.ndarray,
    classes: np.ndarray,
) -> np.ndarray:
    return np.asarray(
        [
            calibrator.calibrate(float(c), class_id=int(cls_id))
            for c, cls_id in zip(confs, classes, strict=True)
        ],
        dtype=np.float64,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Fit Post-hoc YOLO Calibration strictly on full val split.")
    parser.add_argument("--weights", type=Path, default=DEFAULT_WEIGHTS)
    parser.add_argument("--dataset-dir", type=Path, default=DEFAULT_DATASET_DIR)
    parser.add_argument("--artifact-json", type=Path, default=DEFAULT_ARTIFACT_JSON)
    parser.add_argument("--eval-report-json", type=Path, default=DEFAULT_EVAL_REPORT_JSON)
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--max-images", type=int, default=0, help="0 evaluates full split (1,470 val / 1,314 test)")
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--write", action="store_true", help="Write calibration block into artifact & report JSON")
    args = parser.parse_args()

    from ultralytics import YOLO

    model = YOLO(str(args.weights))
    cap = args.max_images if args.max_images and args.max_images > 0 else None

    val_confs, val_cls, val_ood, val_y, val_n_img = collect_detection_outcomes(
        model,
        args.dataset_dir / "images" / "val",
        args.dataset_dir / "labels" / "val",
        conf_threshold=args.conf,
        max_images=cap,
        batch_size=args.batch_size,
    )
    fit_res = fit_posthoc_calibration_on_val(val_confs, val_y.astype(np.float64))

    temp_cal = TemperatureScalingCalibrator(temperature=fit_res.temperature)
    cons_a = round(min(1.08, max(0.50, fit_res.platt_scale_a)), 6)
    cons_b = round(min(0.0, fit_res.platt_shift_b), 6)
    per_cls_platt = _fit_hierarchical_platt_on_val(
        val_confs, val_cls, val_y, cons_a, cons_b, shrinkage=0.20
    )
    platt_cal = PlattScalingCalibrator(
        scale_a=cons_a,
        shift_b=cons_b,
        per_class_params=per_cls_platt,
    )

    val_cal_t = _apply_calibrator(temp_cal, val_confs, val_cls)
    val_cal_p = _apply_calibrator(platt_cal, val_confs, val_cls)
    val_nll_t = round(compute_binary_nll_vec(val_cal_t, val_y.astype(np.float64)), 6)
    val_ece_t = round(compute_ece_vec(val_cal_t, val_y.astype(np.float64)), 6)
    val_nll_p = round(compute_binary_nll_vec(val_cal_p, val_y.astype(np.float64)), 6)
    val_ece_p = round(compute_ece_vec(val_cal_p, val_y.astype(np.float64)), 6)

    # Select strictly on VAL metrics only (zero test peeking!)
    tau = 0.80
    val_fp80_t = int(np.sum((val_cal_t >= tau) & (val_y == 0)))
    val_fp80_p = int(np.sum((val_cal_p >= tau) & (val_y == 0)))
    if (val_ece_p <= val_ece_t and val_nll_p <= val_nll_t) or (
        val_fp80_p < val_fp80_t and val_nll_p <= val_nll_t + 0.005
    ):
        chosen_cal: TemperatureScalingCalibrator | PlattScalingCalibrator = platt_cal
        chosen_method = "platt_scaling"
        val_confs_cal = val_cal_p
        val_nll_after = val_nll_p
        val_ece_after = val_ece_p
    else:
        chosen_cal = temp_cal
        chosen_method = "temperature_scaling"
        val_confs_cal = val_cal_t
        val_nll_after = val_nll_t
        val_ece_after = val_ece_t

    # Read-only evaluation on held-out TEST split (1,314 images)
    test_confs, test_cls, test_ood, test_y, test_n_img = collect_detection_outcomes(
        model,
        args.dataset_dir / "images" / "test",
        args.dataset_dir / "labels" / "test",
        conf_threshold=args.conf,
        max_images=cap,
        batch_size=args.batch_size,
    )
    test_confs_cal = _apply_calibrator(chosen_cal, test_confs, test_cls)
    test_nll_before = round(compute_binary_nll_vec(test_confs, test_y.astype(np.float64)), 6)
    test_nll_after = round(compute_binary_nll_vec(test_confs_cal, test_y.astype(np.float64)), 6)
    test_ece_before = round(compute_ece_vec(test_confs, test_y.astype(np.float64)), 6)
    test_ece_after = round(compute_ece_vec(test_confs_cal, test_y.astype(np.float64)), 6)

    val_fp_high_before = int(np.sum((val_confs >= tau) & (val_y == 0)))
    val_fp_high_after = int(np.sum((val_confs_cal >= tau) & (val_y == 0)))
    test_fp_high_before = int(np.sum((test_confs >= tau) & (test_y == 0)))
    test_fp_high_after = int(np.sum((test_confs_cal >= tau) & (test_y == 0)))
    test_ood_fp_high_before = int(np.sum((test_confs >= tau) & (test_ood == 1)))
    test_ood_fp_high_after = int(np.sum((test_confs_cal >= tau) & (test_ood == 1)))

    calibration_block: dict[str, object] = {
        "enabled": True,
        "method": chosen_method,
        "temperature": fit_res.temperature,
        "platt_scale_a": cons_a if chosen_method == "platt_scaling" else fit_res.platt_scale_a,
        "platt_shift_b": cons_b if chosen_method == "platt_scaling" else fit_res.platt_shift_b,
        "per_class_params": {str(k): [v[0], v[1]] for k, v in sorted(per_cls_platt.items())}
        if chosen_method == "platt_scaling"
        else {},
        "fitted_on_split": "val",
        "fitted_at_utc": datetime.now(timezone.utc).isoformat(),
        "val_images_evaluated": val_n_img,
        "val_detections_evaluated": int(val_confs.size),
        "val_nll_before": fit_res.val_nll_before,
        "val_nll_after": val_nll_after,
        "val_ece_before": fit_res.val_ece_before,
        "val_ece_after": val_ece_after,
        "val_high_conf_fp_before_tau80": val_fp_high_before,
        "val_high_conf_fp_after_tau80": val_fp_high_after,
        "test_images_evaluated": test_n_img,
        "test_detections_evaluated": int(test_confs.size),
        "test_nll_before": test_nll_before,
        "test_nll_after": test_nll_after,
        "test_ece_before": test_ece_before,
        "test_ece_after": test_ece_after,
        "test_high_conf_fp_before_tau80": test_fp_high_before,
        "test_high_conf_fp_after_tau80": test_fp_high_after,
        "test_ood_high_conf_fp_before_tau80": test_ood_fp_high_before,
        "test_ood_high_conf_fp_after_tau80": test_ood_fp_high_after,
    }

    print(json.dumps(calibration_block, indent=2, ensure_ascii=False))

    if args.write:
        if args.artifact_json.exists():
            artifact = json.loads(args.artifact_json.read_text(encoding="utf-8"))
            artifact["calibration"] = calibration_block
            args.artifact_json.write_text(
                json.dumps(artifact, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        if args.eval_report_json.exists():
            report = json.loads(args.eval_report_json.read_text(encoding="utf-8"))
            report.setdefault("evaluation", {})["calibration"] = calibration_block
            args.eval_report_json.write_text(
                json.dumps(report, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        print("Persisted full calibration metrics into artifact and test evaluation report.")


if __name__ == "__main__":
    main()
