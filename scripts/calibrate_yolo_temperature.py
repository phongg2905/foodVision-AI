"""Post-hoc YOLO Probability Calibration Script (`TP 01`, `NFR-11`, `[002]`, `[004]`).

Implements Calibration-Inference Distribution Parity (`P_cal(S, Y) == P_prod(S, Y)`):
1. Collects raw detections directly through production `UltralyticsYOLOBackend.predict_raw()`
   (matching runtime adaptive `imgsz`, SAHI tiling, and multi-scale box fusion).
2. Dynamically supports all `len(model.names)` classes (e.g., 48 classes `0..47` or 20 classes
   `0..19`) with zero hardcoded `range(20)` truncation.
3. Fits HITL-safe Temperature Scaling (`T*`) and Cost-Sensitive Hierarchical Platt Scaling
   STRICTLY on 100% of the validation split (`--max-images 0`, zero `test` touch per `NFR-11`)
   under the hard safety constraint:
       `val_high_conf_fp_after_tau80 <= val_high_conf_fp_before_tau80` (at `tau = 0.80`).
4. Persists calibration into `backend/configs/yolo_model_artifact.json` and writes 48-class
   reports to `backend/configs/yolo_48_test_evaluation_report.json` by default, protecting the
   legacy 20-class `backend/configs/yolo_test_evaluation_report.json` from accidental overwrite.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import sys
import zipfile

import numpy as np
from PIL import Image, ImageOps
from scipy.optimize import minimize

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.ai.yolo_detector.backend import UltralyticsYOLOBackend  # noqa: E402
from app.ai.yolo_detector.calibration import (  # noqa: E402
    PlattScalingCalibrator,
    TemperatureScalingCalibrator,
    compute_binary_nll_vec,
    compute_brier_score_vec,
    compute_ece_vec,
    fit_posthoc_calibration_on_val,
    probs_to_logits_vec,
    sigmoid_vec,
)

DEFAULT_WEIGHTS = BACKEND_DIR / "weights" / "yolo" / "ingredients_best.pt"
DEFAULT_DATASET_48_DIR = REPO_ROOT / "datasets" / "processed" / "food-ingredients-48-v2"
DEFAULT_DATASET_48_ZIP = REPO_ROOT / "datasets" / "processed" / "food-ingredients-48-v2-colab.zip"
DEFAULT_DATASET_20_DIR = REPO_ROOT / "datasets" / "processed" / "food-ingredients-v1"
DEFAULT_ARTIFACT_JSON = BACKEND_DIR / "configs" / "yolo_model_artifact.json"
DEFAULT_EVAL_REPORT_20_JSON = BACKEND_DIR / "configs" / "yolo_test_evaluation_report.json"
DEFAULT_EVAL_REPORT_48_JSON = BACKEND_DIR / "configs" / "yolo_48_test_evaluation_report.json"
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


def _parse_yolo_label_text(raw_text: str) -> tuple[np.ndarray, np.ndarray]:
    """Parse normalized YOLO `(class_id, cx, cy, w, h)` text into `(cls_ids, xyxy_norm)`."""
    cls_list: list[int] = []
    boxes: list[list[float]] = []
    for raw_line in raw_text.splitlines():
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


def _load_yolo_labels(label_path: Path) -> tuple[np.ndarray, np.ndarray]:
    if not label_path.exists():
        return np.empty((0,), dtype=np.int64), np.empty((0, 4), dtype=np.float64)
    return _parse_yolo_label_text(label_path.read_text(encoding="utf-8"))


def _match_predictions_to_gt(
    pred_xyxyn: np.ndarray,
    pred_confs: np.ndarray,
    pred_cls: np.ndarray,
    gt_cls: np.ndarray,
    gt_boxes: np.ndarray,
    *,
    iou_match_threshold: float = 0.50,
) -> tuple[list[float], list[int], list[int], list[int]]:
    is_ood_img = 1 if gt_cls.size == 0 else 0
    if pred_confs.size == 0:
        return [], [], [], []
    order = np.argsort(-pred_confs)
    pred_xyxyn = pred_xyxyn[order]
    pred_confs = pred_confs[order]
    pred_cls = pred_cls[order]

    iou_mat = _compute_iou_matrix(pred_xyxyn, gt_boxes)
    matched_gt: set[int] = set()
    confs_out: list[float] = []
    cls_out: list[int] = []
    ood_out: list[int] = []
    correct_out: list[int] = []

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
            correct_out.append(1)
        else:
            correct_out.append(0)
        confs_out.append(float(pred_confs[p_idx]))
        cls_out.append(cls_id)
        ood_out.append(is_ood_img)
    return confs_out, cls_out, ood_out, correct_out


# THUẬT TOÁN: Thu thập Mẫu Hiệu chuẩn Đúng Phân bố Suy luận Thực tế (`UltralyticsYOLOBackend.predict_raw`)
# Cơ chế: Chạy đúng pipeline suy luận sản xuất (`predict_raw` với adaptive `imgsz` + SAHI + multi-scale fusion)
#         trên thư mục ảnh hoặc tệp `.zip` để bảo đảm Calibration-Inference Distribution Parity.
# Độ phức tạp: Time O(N_img * (T_prod_infer + N_pred * N_gt)), Space O(N_total_det).
def collect_detection_outcomes_production(
    backend: UltralyticsYOLOBackend,
    *,
    images_dir: Path | None = None,
    labels_dir: Path | None = None,
    dataset_zip: Path | None = None,
    split: str = "val",
    conf_threshold: float = 0.25,
    iou_match_threshold: float = 0.50,
    max_images: int | None = None,
    progress_every: int = 100,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, int]:
    all_confs: list[float] = []
    all_classes: list[int] = []
    all_is_ood: list[int] = []
    all_correct: list[int] = []
    evaluated_images = 0

    def _run_one(rgb_array: np.ndarray, gt_cls: np.ndarray, gt_boxes: np.ndarray) -> None:
        raw_preds = backend.predict_raw(rgb_array, confidence_threshold=conf_threshold)
        if not raw_preds:
            return
        pred_xyxyn = np.asarray(
            [[p.x1, p.y1, p.x2, p.y2] for p in raw_preds], dtype=np.float64
        )
        pred_confs = np.asarray([p.confidence for p in raw_preds], dtype=np.float64)
        pred_cls = np.asarray([p.class_id for p in raw_preds], dtype=np.int64)
        c_o, cl_o, ood_o, y_o = _match_predictions_to_gt(
            pred_xyxyn,
            pred_confs,
            pred_cls,
            gt_cls,
            gt_boxes,
            iou_match_threshold=iou_match_threshold,
        )
        all_confs.extend(c_o)
        all_classes.extend(cl_o)
        all_is_ood.extend(ood_o)
        all_correct.extend(y_o)

    if dataset_zip is not None:
        with zipfile.ZipFile(dataset_zip, "r") as zf:
            names_set = set(zf.namelist())
            prefix = f"images/{split}/"
            members = sorted(
                n
                for n in names_set
                if n.startswith(prefix) and Path(n).suffix.lower() in IMAGE_EXTENSIONS
            )
            if max_images is not None and max_images > 0 and len(members) > max_images:
                indices = np.linspace(0, len(members) - 1, num=max_images, dtype=np.int64)
                members = [members[int(i)] for i in indices]

            total = len(members)
            for idx, member in enumerate(members, start=1):
                stem = Path(member).stem
                lbl_member = f"labels/{split}/{stem}.txt"
                lbl_text = zf.read(lbl_member).decode("utf-8") if lbl_member in names_set else ""
                gt_cls, gt_boxes = _parse_yolo_label_text(lbl_text)
                with Image.open(io.BytesIO(zf.read(member))) as im:
                    rgb = np.asarray(ImageOps.exif_transpose(im).convert("RGB"), dtype=np.uint8)
                _run_one(rgb, gt_cls, gt_boxes)
                evaluated_images += 1
                if progress_every > 0 and (idx % progress_every == 0 or idx == total):
                    print(
                        f"  [{split}] calibrated {idx}/{total} images ({len(all_confs)} detections)...",
                        flush=True,
                    )
    else:
        if images_dir is None or labels_dir is None or not images_dir.is_dir():
            return (
                np.empty((0,), dtype=np.float64),
                np.empty((0,), dtype=np.int64),
                np.empty((0,), dtype=np.int64),
                np.empty((0,), dtype=np.int64),
                0,
            )
        image_paths = sorted(
            p for p in images_dir.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
        )
        if max_images is not None and max_images > 0 and len(image_paths) > max_images:
            indices = np.linspace(0, len(image_paths) - 1, num=max_images, dtype=np.int64)
            image_paths = [image_paths[int(i)] for i in indices]

        total = len(image_paths)
        for idx, img_path in enumerate(image_paths, start=1):
            gt_cls, gt_boxes = _load_yolo_labels(labels_dir / f"{img_path.stem}.txt")
            with Image.open(img_path) as im:
                rgb = np.asarray(ImageOps.exif_transpose(im).convert("RGB"), dtype=np.uint8)
            _run_one(rgb, gt_cls, gt_boxes)
            evaluated_images += 1
            if progress_every > 0 and (idx % progress_every == 0 or idx == total):
                print(
                    f"  [{split}] calibrated {idx}/{total} images ({len(all_confs)} detections)...",
                    flush=True,
                )

    return (
        np.asarray(all_confs, dtype=np.float64),
        np.asarray(all_classes, dtype=np.int64),
        np.asarray(all_is_ood, dtype=np.int64),
        np.asarray(all_correct, dtype=np.int64),
        evaluated_images,
    )


# THUẬT TOÁN: Hiệu chuẩn Hậu nghiệm Platt Phân cấp Co rút L2 Theo Đủ K Lớp (An toàn HITL)
# Cơ chế: Duyệt động toàn bộ `range(num_classes)` (48 hoặc 20 lớp), tối ưu `(a_c, b_c)` có điều chuẩn
#         L2 co rút về `(global_a, global_b)` với trọng số phạt FP `w_fp`; chỉ chấp nhận tham số riêng
#         của lớp `c` khi giảm NLL lớp mà KHÔNG làm tăng `FP@0.80` của lớp đó trên tập `val`.
# Độ phức tạp: Time O(K * I_lbfgs * N_c), Space O(N_val).
def _fit_hierarchical_platt_on_val(
    val_confs: np.ndarray,
    val_classes: np.ndarray,
    val_y: np.ndarray,
    global_a: float,
    global_b: float,
    *,
    num_classes: int,
    min_class_samples: int = 30,
    shrinkage: float = 0.50,
    review_threshold: float = 0.80,
    fp_penalty_weight: float = 8.0,
) -> dict[int, tuple[float, float]]:
    logits = probs_to_logits_vec(val_confs)
    labels = val_y.astype(np.float64)
    tau = float(review_threshold)
    tau_logit = float(probs_to_logits_vec(np.array([tau]))[0])
    per_class: dict[int, tuple[float, float]] = {}

    for cls_id in range(num_classes):
        mask = val_classes == cls_id
        if int(np.sum(mask)) < min_class_samples:
            continue
        z_c = logits[mask]
        p_c = val_confs[mask]
        y_c = labels[mask]
        fp_c = y_c == 0.0

        base_probs_c = sigmoid_vec((global_a * z_c) + global_b)
        base_nll_c = compute_binary_nll_vec(base_probs_c, y_c)
        base_fp80_c = int(np.sum((base_probs_c >= tau) & fp_c))
        raw_fp80_c = int(np.sum((p_c >= tau) & fp_c))
        fp_cap_c = min(base_fp80_c, raw_fp80_c)

        # Proper-scoring unweighted NLL + empirical-Bayes L2 shrinkage to (global_a, global_b)
        def _cls_loss(params: np.ndarray) -> float:
            a_val, b_val = float(params[0]), float(params[1])
            aff = (a_val * z_c) + b_val
            nll_val = float(np.mean(np.logaddexp(0.0, aff) - (y_c * aff)))
            prior_pen = shrinkage * (((a_val - global_a) ** 2) + ((b_val - global_b) ** 2))
            return nll_val + prior_pen

        opt = minimize(
            _cls_loss,
            x0=np.array([global_a, global_b], dtype=np.float64),
            bounds=((0.50, 2.20), (-1.50, 1.20)),
            method="L-BFGS-B",
        )
        cand_a = round(float(opt.x[0]), 6)
        cand_b = round(float(opt.x[1]), 6)
        cand_probs_c = sigmoid_vec((cand_a * z_c) + cand_b)
        cand_nll_c = compute_binary_nll_vec(cand_probs_c, y_c)
        cand_fp80_c = int(np.sum((cand_probs_c >= tau) & fp_c))

        # Only accept per-class override when it improves class NLL AND preserves/reduces FP@0.80
        if cand_fp80_c <= fp_cap_c and cand_nll_c < base_nll_c - 0.002:
            per_class[cls_id] = (cand_a, cand_b)
    return per_class


def _apply_calibrator(
    calibrator: TemperatureScalingCalibrator | PlattScalingCalibrator,
    confs: np.ndarray,
    classes: np.ndarray,
) -> np.ndarray:
    if confs.size == 0:
        return np.empty((0,), dtype=np.float64)
    return np.asarray(
        [
            calibrator.calibrate(float(c), class_id=int(cls_id))
            for c, cls_id in zip(confs, classes, strict=True)
        ],
        dtype=np.float64,
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Fit HITL-safe Post-hoc YOLO Calibration on full val split using production predict_raw()."
    )
    parser.add_argument("--weights", type=Path, default=DEFAULT_WEIGHTS)
    parser.add_argument("--dataset-dir", type=Path, default=None)
    parser.add_argument("--dataset-zip", type=Path, default=None)
    parser.add_argument("--artifact-json", type=Path, default=DEFAULT_ARTIFACT_JSON)
    parser.add_argument("--eval-report-json", type=Path, default=None)
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument(
        "--max-images",
        type=int,
        default=0,
        help="0 evaluates 100% of val split (1,274 for 48-cls / 1,470 for 20-cls)",
    )
    parser.add_argument(
        "--fp-penalty-weight",
        type=float,
        default=8.0,
        help="Cost-sensitive penalty weight for false positives near/above tau = 0.80",
    )
    parser.add_argument(
        "--cache-val-npz",
        type=Path,
        default=None,
        help="Optional .npz cache path to reuse collected production val outcomes without re-running YOLO",
    )
    parser.add_argument(
        "--write",
        action="store_true",
        help="Persist calibration block into artifact & matching class-count eval report JSON",
    )
    args = parser.parse_args()

    backend = UltralyticsYOLOBackend(args.weights)
    backend.load()
    raw_names = getattr(backend._model, "names", None)
    num_classes = len(raw_names) if isinstance(raw_names, (dict, list, tuple)) and len(raw_names) > 0 else 48
    print(f"Loaded production UltralyticsYOLOBackend ({args.weights.name}, nc={num_classes})", flush=True)

    # Resolve dataset source cleanly without hardcoding 20-class paths
    dataset_zip = args.dataset_zip
    dataset_dir = args.dataset_dir
    if dataset_dir is None and dataset_zip is None:
        if num_classes == 48:
            if DEFAULT_DATASET_48_DIR.is_dir():
                dataset_dir = DEFAULT_DATASET_48_DIR
            elif DEFAULT_DATASET_48_ZIP.is_file():
                dataset_zip = DEFAULT_DATASET_48_ZIP
            else:
                raise FileNotFoundError(
                    f"48-class dataset not found at {DEFAULT_DATASET_48_DIR} or {DEFAULT_DATASET_48_ZIP}"
                )
        else:
            dataset_dir = DEFAULT_DATASET_20_DIR

    # Resolve eval report target cleanly so 48-class runs NEVER clobber legacy 20-class report
    eval_report_json = args.eval_report_json or (
        DEFAULT_EVAL_REPORT_48_JSON if num_classes == 48 else DEFAULT_EVAL_REPORT_20_JSON
    )
    if (
        num_classes == 48
        and eval_report_json.resolve() == DEFAULT_EVAL_REPORT_20_JSON.resolve()
    ):
        raise ValueError(
            "Refusing to overwrite legacy 20-class yolo_test_evaluation_report.json with 48-class calibration! "
            "Use backend/configs/yolo_48_test_evaluation_report.json instead."
        )

    cap = args.max_images if args.max_images and args.max_images > 0 else None

    if args.cache_val_npz and args.cache_val_npz.is_file():
        cached = np.load(args.cache_val_npz)
        val_confs = cached["confs"]
        val_cls = cached["classes"]
        _val_ood = cached["is_ood"]
        val_y = cached["correct"]
        val_n_img = int(cached["num_images"])
        print(f"Loaded cached production val outcomes ({val_n_img} images, {val_confs.size} detections)", flush=True)
    else:
        val_confs, val_cls, _val_ood, val_y, val_n_img = collect_detection_outcomes_production(
            backend,
            images_dir=(dataset_dir / "images" / "val") if dataset_dir else None,
            labels_dir=(dataset_dir / "labels" / "val") if dataset_dir else None,
            dataset_zip=dataset_zip,
            split="val",
            conf_threshold=args.conf,
            max_images=cap,
        )
        if args.cache_val_npz:
            args.cache_val_npz.parent.mkdir(parents=True, exist_ok=True)
            np.savez_compressed(
                args.cache_val_npz,
                confs=val_confs,
                classes=val_cls,
                is_ood=_val_ood,
                correct=val_y,
                num_images=np.asarray(val_n_img, dtype=np.int64),
            )
    if val_confs.size == 0:
        raise RuntimeError("No validation detections collected; cannot fit calibration.")

    tau = 0.80
    fit_res = fit_posthoc_calibration_on_val(
        val_confs,
        val_y.astype(np.float64),
        review_threshold=tau,
        fp_penalty_weight=args.fp_penalty_weight,
        enforce_hitl_fp_safety=True,
    )

    temp_cal = TemperatureScalingCalibrator(temperature=fit_res.temperature)
    global_platt_cal = PlattScalingCalibrator(
        scale_a=fit_res.platt_scale_a,
        shift_b=fit_res.platt_shift_b,
    )

    val_fp_high_before = int(np.sum((val_confs >= tau) & (val_y == 0)))
    candidates: list[
        tuple[str, TemperatureScalingCalibrator | PlattScalingCalibrator, dict[int, tuple[float, float]]]
    ] = [
        ("temperature_scaling", temp_cal, {}),
        ("platt_scaling", global_platt_cal, {}),
    ]
    for shrink in (0.35, 0.50, 0.80):
        per_cls_s = _fit_hierarchical_platt_on_val(
            val_confs,
            val_cls,
            val_y,
            fit_res.platt_scale_a,
            fit_res.platt_shift_b,
            num_classes=num_classes,
            shrinkage=shrink,
            review_threshold=tau,
            fp_penalty_weight=args.fp_penalty_weight,
        )
        candidates.append(
            (
                "platt_scaling",
                PlattScalingCalibrator(
                    scale_a=fit_res.platt_scale_a,
                    shift_b=fit_res.platt_shift_b,
                    per_class_params=per_cls_s,
                ),
                per_cls_s,
            )
        )

    safe_evals: list[
        tuple[
            str,
            TemperatureScalingCalibrator | PlattScalingCalibrator,
            dict[int, tuple[float, float]],
            np.ndarray,
            float,
            float,
            float,
            int,
        ]
    ] = []

    for method_name, cal_obj, p_cls in candidates:
        val_cal = _apply_calibrator(cal_obj, val_confs, val_cls)
        fp_after = int(np.sum((val_cal >= tau) & (val_y == 0)))
        if fp_after > val_fp_high_before:
            continue
        nll_val = round(compute_binary_nll_vec(val_cal, val_y.astype(np.float64)), 6)
        ece_val = round(compute_ece_vec(val_cal, val_y.astype(np.float64)), 6)
        brier_val = round(compute_brier_score_vec(val_cal, val_y.astype(np.float64)), 6)
        safe_evals.append(
            (
                method_name,
                cal_obj,
                p_cls,
                val_cal,
                nll_val,
                ece_val,
                brier_val,
                fp_after,
            )
        )

    assert safe_evals, "Safe calibrator selection must always succeed"
    # Enforce dual improvement (FP@0.80 <= before AND ECE <= before) whenever achievable
    dual_safe = [
        item
        for item in safe_evals
        if item[5] <= fit_res.val_ece_before + 1e-6 and item[4] <= fit_res.val_nll_before + 1e-6
    ]
    pool = dual_safe if dual_safe else safe_evals
    best_choice = min(pool, key=lambda item: (item[4] + (0.5 * item[5]), item[7]))
    (
        chosen_method,
        chosen_cal,
        chosen_per_cls,
        _val_confs_cal,
        val_nll_after,
        val_ece_after,
        val_brier_after,
        val_fp_high_after,
    ) = best_choice

    # Read-only evaluation on held-out TEST split when available on disk (zero fitting on test!)
    has_test = bool(dataset_dir is not None and (dataset_dir / "images" / "test").is_dir())
    if has_test:
        test_confs, test_cls, test_ood, test_y, test_n_img = collect_detection_outcomes_production(
            backend,
            images_dir=dataset_dir / "images" / "test",
            labels_dir=dataset_dir / "labels" / "test",
            split="test",
            conf_threshold=args.conf,
            max_images=cap,
        )
        test_confs_cal = _apply_calibrator(chosen_cal, test_confs, test_cls)
        test_nll_before = round(compute_binary_nll_vec(test_confs, test_y.astype(np.float64)), 6)
        test_nll_after = round(compute_binary_nll_vec(test_confs_cal, test_y.astype(np.float64)), 6)
        test_ece_before = round(compute_ece_vec(test_confs, test_y.astype(np.float64)), 6)
        test_ece_after = round(compute_ece_vec(test_confs_cal, test_y.astype(np.float64)), 6)
        test_brier_before = round(compute_brier_score_vec(test_confs, test_y.astype(np.float64)), 6)
        test_brier_after = round(compute_brier_score_vec(test_confs_cal, test_y.astype(np.float64)), 6)
        test_fp_high_before = int(np.sum((test_confs >= tau) & (test_y == 0)))
        test_fp_high_after = int(np.sum((test_confs_cal >= tau) & (test_y == 0)))
        test_ood_fp_high_before = int(np.sum((test_confs >= tau) & (test_ood == 1)))
        test_ood_fp_high_after = int(np.sum((test_confs_cal >= tau) & (test_ood == 1)))
        test_det_count = int(test_confs.size)
    else:
        test_n_img = 0
        test_det_count = 0
        test_nll_before = None
        test_nll_after = None
        test_ece_before = None
        test_ece_after = None
        test_brier_before = None
        test_brier_after = None
        test_fp_high_before = None
        test_fp_high_after = None
        test_ood_fp_high_before = None
        test_ood_fp_high_after = None

    calibration_block: dict[str, object] = {
        "enabled": True,
        "method": chosen_method,
        "temperature": fit_res.temperature,
        "platt_scale_a": fit_res.platt_scale_a,
        "platt_shift_b": fit_res.platt_shift_b,
        "per_class_params": {str(k): [v[0], v[1]] for k, v in sorted(chosen_per_cls.items())}
        if chosen_method == "platt_scaling"
        else {},
        "num_classes": num_classes,
        "inference_parity": "UltralyticsYOLOBackend.predict_raw",
        "hitl_fp_safety_enforced": True,
        "fitted_on_split": "val",
        "fitted_at_utc": datetime.now(timezone.utc).isoformat(),
        "val_images_evaluated": val_n_img,
        "val_detections_evaluated": int(val_confs.size),
        "val_nll_before": fit_res.val_nll_before,
        "val_nll_after": val_nll_after,
        "val_ece_before": fit_res.val_ece_before,
        "val_ece_after": val_ece_after,
        "val_brier_before": fit_res.val_brier_before,
        "val_brier_after": val_brier_after,
        "val_high_conf_fp_before_tau80": val_fp_high_before,
        "val_high_conf_fp_after_tau80": val_fp_high_after,
        "test_images_evaluated": test_n_img,
        "test_detections_evaluated": test_det_count,
        "test_nll_before": test_nll_before,
        "test_nll_after": test_nll_after,
        "test_ece_before": test_ece_before,
        "test_ece_after": test_ece_after,
        "test_brier_before": test_brier_before,
        "test_brier_after": test_brier_after,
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
        if eval_report_json.exists():
            report = json.loads(eval_report_json.read_text(encoding="utf-8"))
            if "evaluation" in report and isinstance(report["evaluation"], dict):
                report["evaluation"]["calibration"] = calibration_block
            else:
                report["calibration"] = calibration_block
            eval_report_json.write_text(
                json.dumps(report, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        print(
            f"Persisted HITL-safe calibration into {args.artifact_json.name} and {eval_report_json.name}."
        )


if __name__ == "__main__":
    main()
