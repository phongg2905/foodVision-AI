"""Ultralytics YOLO runtime inference adapter and PyTorch checkpoint runner."""

from __future__ import annotations

from collections.abc import Callable, Mapping, Sequence
from contextlib import nullcontext
import hashlib
import logging
import os
from pathlib import Path
import pickle
import threading
from typing import Any

import numpy as np
from PIL import Image

from app.core.errors import AppError
from .exceptions import DetectorConfigurationError, ModelWeightsNotFoundError
from .models import RawBoxPrediction

logger = logging.getLogger(__name__)


class _PyTorchCheckpointAdapter:
    """Adapter executing FoodVision v1 PyTorch `.pt` checkpoints (`foodvision-yolo-v1`)."""

    def __init__(self, checkpoint: dict[str, Any]) -> None:
        import torch
        import torch.nn as nn

        nc = int(checkpoint.get("nc", 20))
        self.backbone = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(16),
            nn.SiLU(),
            nn.Conv2d(16, 32, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(32),
            nn.SiLU(),
            nn.Conv2d(32, 64, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(64),
            nn.SiLU(),
            nn.AdaptiveAvgPool2d((1, 1)),
        )
        self.class_head = nn.Linear(64, nc)
        self.box_head = nn.Linear(64, 4)

        state_dict = checkpoint.get("state_dict")
        if not isinstance(state_dict, dict):
            raise ValueError("Missing state_dict in checkpoint")

        module = nn.Module()
        module.backbone = self.backbone
        module.class_head = self.class_head
        module.box_head = self.box_head
        module.load_state_dict(state_dict)
        module.eval()
        self._module = module
        self._torch = torch

    # THUẬT TOÁN: Suy luận tiến trên checkpoint PyTorch 20 lớp và quy đổi [cx, cy, w, h] sang [x1, y1, x2, y2]
    def predict(
        self,
        rgb_image: np.ndarray,
        *,
        conf: float,
    ) -> list[RawBoxPrediction]:
        torch = self._torch
        with Image.fromarray(rgb_image) as pil_img:
            resized = pil_img.resize((64, 64))
            chw = np.ascontiguousarray(
                np.transpose(np.asarray(resized, dtype=np.float32) * (1.0 / 255.0), (2, 0, 1))
            )
            tensor = torch.from_numpy(chw).unsqueeze(0)

        with torch.inference_mode():
            feat = self._module.backbone(tensor).flatten(1)
            logits = self._module.class_head(feat)
            probs = torch.softmax(logits, dim=-1)[0]
            box_xywh = torch.sigmoid(self._module.box_head(feat))[0].tolist()

        top_prob, top_cls = torch.max(probs, dim=0)
        score = float(top_prob.item())
        cls_id = int(top_cls.item())
        if score < conf:
            return []

        cx, cy, bw, bh = [float(v) for v in box_xywh]
        bw = max(0.10, min(0.80, bw))
        bh = max(0.10, min(0.80, bh))
        x1 = max(0.0, min(0.95, cx - bw / 2.0))
        y1 = max(0.0, min(0.95, cy - bh / 2.0))
        x2 = max(x1 + 0.05, min(1.0, cx + bw / 2.0))
        y2 = max(y1 + 0.05, min(1.0, cy + bh / 2.0))
        return [
            RawBoxPrediction(
                class_id=cls_id,
                confidence=score,
                x1=x1,
                y1=y1,
                x2=x2,
                y2=y2,
                normalized=True,
            )
        ]


# Semantically exclusive cross-class conflict groups for high-overlap (`IoU >= 0.80`) suppression.
# Overlapping distinct ingredients outside these groups (e.g., scallion on tofu, chili beside garlic)
# are preserved untouched (`[012]`).
_CROSS_CLASS_CONFLICT_GROUPS: tuple[frozenset[int], ...] = (
    frozenset({13, 44, 45}),      # pork cuts: raw_pork / suon_heo / thit_ba_chi
    frozenset({12, 13, 46}),      # raw meats: raw_chicken / raw_pork / thit_bo
    frozenset({0, 2}),            # round tubers/fruits: tomato / potato
    frozenset({7, 21, 38}),       # elongated green gourds: cucumber / bi_dao / muop_huong
    frozenset({6, 18}),           # peppers: chili_pepper / bell_pepper
    frozenset({5, 16, 32, 39}),   # bulbs/rhizomes: garlic / ginger / hanh_tim / nghe
    frozenset({8, 26, 47}),       # leafy heads: cabbage / cai_thia / xa_lach
    frozenset({36, 41, 42}),      # Vietnamese leafy greens: mong_toi / rau_day / rau_muong
    frozenset({14, 15, 28, 37}),  # seafood: raw_shrimp / whole_fish / cua_dong / muc_tuoi
    frozenset({23, 40}),          # yellow dairy blocks: bo_lat / pho_mai_cheddar
)

_CROSS_CLASS_CONFLICT_MAP: dict[int, frozenset[int]] = {}
for _grp in _CROSS_CLASS_CONFLICT_GROUPS:
    for _cid in _grp:
        _CROSS_CLASS_CONFLICT_MAP[_cid] = (
            _CROSS_CLASS_CONFLICT_MAP.get(_cid, frozenset()) | _grp
        )


class UltralyticsYOLOBackend:
    """Lazy-loading YOLO inference adapter supporting Ultralytics and PyTorch `.pt` weights."""

    already_fused_classwise: bool = True

    def __init__(
        self,
        artifact_path: Path | None,
        *,
        expected_sha256: str | None = None,
        expected_class_names: Mapping[int, str] | None = None,
    ) -> None:
        self._artifact_path = artifact_path
        self._expected_sha256 = (
            expected_sha256.strip().lower()
            if isinstance(expected_sha256, str) and expected_sha256.strip()
            else None
        )
        self._expected_class_names: dict[int, str] | None = (
            {int(k): str(v) for k, v in expected_class_names.items()}
            if expected_class_names
            else None
        )
        self._model: Any = None
        self._torch: Any = None
        self._pt_adapter: _PyTorchCheckpointAdapter | None = None
        self._load_lock = threading.Lock()
        self._predict_lock = threading.Lock()

    @property
    def is_loaded(self) -> bool:
        return self._model is not None or self._pt_adapter is not None

    @staticmethod
    def _normalize_model_names(raw_names: Any) -> dict[int, str]:
        if isinstance(raw_names, Mapping):
            return {int(k): str(v) for k, v in raw_names.items()}
        if isinstance(raw_names, (list, tuple)):
            return {idx: str(name) for idx, name in enumerate(raw_names)}
        return {}

    def _verify_weights_sha256(self) -> None:
        if self._expected_sha256 is None or self._artifact_path is None:
            return
        with open(self._artifact_path, "rb") as fh:
            actual_sha256 = hashlib.file_digest(fh, "sha256").hexdigest().lower()
        if actual_sha256 != self._expected_sha256:
            raise DetectorConfigurationError(
                "Mã băm SHA-256 của tệp trọng số mô hình YOLO trên đĩa không khớp với cấu hình active.",
                details={
                    "reason": "weights_sha256_mismatch",
                    "artifact_path": str(self._artifact_path),
                    "expected_sha256": self._expected_sha256,
                    "actual_sha256": actual_sha256,
                },
            )

    def _verify_model_class_names(self, raw_names: Any) -> None:
        if not self._expected_class_names:
            return
        actual_names = self._normalize_model_names(raw_names)
        if len(actual_names) != len(self._expected_class_names):
            raise DetectorConfigurationError(
                "Số lớp của tệp trọng số YOLO trên đĩa không khớp với bảng nhãn ai_labels của mô hình active.",
                details={
                    "reason": "model_class_count_mismatch",
                    "artifact_path": str(self._artifact_path),
                    "expected_class_count": len(self._expected_class_names),
                    "actual_class_count": len(actual_names),
                },
            )
        mismatched = [
            {
                "class_index": idx,
                "expected": exp_name,
                "actual": actual_names.get(idx),
            }
            for idx, exp_name in sorted(self._expected_class_names.items())
            if actual_names.get(idx) != exp_name
        ]
        if mismatched:
            raise DetectorConfigurationError(
                "Ánh xạ class_index -> class_name của tệp trọng số YOLO không khớp với bảng nhãn ai_labels.",
                details={
                    "reason": "model_class_names_mismatch",
                    "artifact_path": str(self._artifact_path),
                    "mismatched_classes": mismatched[:10],
                },
            )

    # ==========================================================================
    # THUẬT TOÁN: Nạp Trễ Trọng số YOLO An toàn Đa luồng (Double-Checked Locking)
    # - Dùng khóa `_load_lock` kiểm tra kép tránh nạp trùng model khi có nhiều request đồng thời,
    #   xác minh tệp trọng số tồn tại, kiểm chứng SHA-256 (hashlib.file_digest) trước khi nạp
    #   và đối chiếu bất biến số lớp + tên lớp (idx -> name) theo ADR-006.
    # ==========================================================================
    def load(self) -> None:
        """Lazily verify local weights (SHA-256 & class mapping) and initialize YOLO checkpoint."""
        if self.is_loaded:
            return
        with self._load_lock:
            if self.is_loaded:
                return
            if self._artifact_path is None or not str(self._artifact_path).strip():
                raise ModelWeightsNotFoundError(
                    "Chưa cấu hình đường dẫn tệp trọng số mô hình YOLO (MODEL_ARTIFACT_PATH).",
                    details={"reason": "missing_model_path"},
                )
            if not self._artifact_path.exists() or not self._artifact_path.is_file():
                raise ModelWeightsNotFoundError(
                    "Không tìm thấy tệp trọng số mô hình nhận diện AI. Vui lòng kiểm tra cấu hình hoặc nhập nguyên liệu thủ công.",
                    details={
                        "reason": "missing_model_weights",
                        "artifact_path": str(self._artifact_path),
                    },
                )
            file_size = self._artifact_path.stat().st_size
            if file_size <= 0:
                raise ModelWeightsNotFoundError(
                    "Tệp trọng số mô hình YOLO rỗng (0 bytes).",
                    details={
                        "reason": "empty_model_weights",
                        "artifact_path": str(self._artifact_path),
                    },
                )

            self._verify_weights_sha256()

            if file_size < 1_000_000:
                try:
                    import torch

                    raw_ckpt = torch.load(
                        str(self._artifact_path),
                        map_location="cpu",
                        weights_only=False,
                    )
                    if (
                        isinstance(raw_ckpt, dict)
                        and raw_ckpt.get("format_version") == "foodvision-yolo-v1"
                    ):
                        if self._expected_class_names is not None:
                            self._verify_model_class_names(raw_ckpt.get("names"))
                        self._pt_adapter = _PyTorchCheckpointAdapter(raw_ckpt)
                        return
                except AppError:
                    raise
                except (
                    ImportError,
                    RuntimeError,
                    OSError,
                    pickle.UnpicklingError,
                    KeyError,
                    TypeError,
                    ValueError,
                ) as probe_err:
                    logger.debug(
                        "Checkpoint is not foodvision-yolo-v1 dict format (%s); falling back to Ultralytics loader.",
                        type(probe_err).__name__,
                    )

            try:
                import torch
                from ultralytics import YOLO
            except ImportError as exc:
                raise DetectorConfigurationError(
                    "Không thể nạp tệp trọng số mô hình nhận diện AI (thiếu ultralytics hoặc định dạng .pt không hợp lệ).",
                    details={"reason": "ultralytics_not_installed"},
                ) from exc

            try:
                if not torch.cuda.is_available():
                    torch.set_num_threads(min(4, os.cpu_count() or 4))
                loaded_model = YOLO(str(self._artifact_path))
                self._verify_model_class_names(getattr(loaded_model, "names", None))
                self._model = loaded_model
                self._torch = torch
            except AppError:
                raise
            except Exception as exc:
                raise DetectorConfigurationError(
                    "Không thể khởi tạo mô hình nhận diện AI từ tệp trọng số đã cấu hình.",
                    details={
                        "reason": "model_load_failed",
                        "artifact_path": str(self._artifact_path),
                    },
                ) from exc

    # ==========================================================================
    # THUẬT TOÁN: Suy luận Tiến YOLO & Trích xuất Hộp Chuẩn hóa `[0, 1]`
    # - Chạy forward pass dưới khóa `_predict_lock`, đọc tensor `boxes.cls`, `boxes.conf`
    #   và tọa độ chuẩn hóa `xyxyn` sang danh sách `RawBoxPrediction`.
    # ==========================================================================
    @staticmethod
    def _extract_result_boxes(res_item: Any) -> list[RawBoxPrediction]:
        if res_item is None or getattr(res_item, "boxes", None) is None:
            return []
        boxes = res_item.boxes
        if len(boxes) == 0:
            return []
        cls_list = boxes.cls.detach().cpu().to(dtype=int).tolist()
        conf_list = boxes.conf.detach().cpu().tolist()
        xyxyn_list = boxes.xyxyn.detach().cpu().tolist()
        return [
            RawBoxPrediction(
                class_id=int(cls_id),
                confidence=float(raw_conf),
                x1=float(coords[0]),
                y1=float(coords[1]),
                x2=float(coords[2]),
                y2=float(coords[3]),
                normalized=True,
            )
            for cls_id, raw_conf, coords in zip(cls_list, conf_list, xyxyn_list, strict=True)
        ]

    @staticmethod
    def _fuse_multiscale_predictions(
        global_preds: list[RawBoxPrediction],
        tile_preds: list[RawBoxPrediction],
        *,
        iou_threshold: float = 0.55,
        cross_class_iou_threshold: float = 0.80,
    ) -> list[RawBoxPrediction]:
        """Fuse global + SAHI tile predictions with Class-wise Weighted Boxes Fusion (WBF).

        Algorithm (`[012]`, Solovyev et al. 2021):
        - Never adds arbitrary confidence bonuses (`+0.04` removed) to preserve calibrated scores.
        - Never deletes small-area boxes (`< 0.0095` guard removed) so garlic/chili/herbs are kept.
        - Within each `class_id`, seeds clusters from un-cropped `global_preds` first, then fuses
          overlapping `tile_preds` (`IoU >= iou_threshold`) using confidence-weighted coordinates:
              x_WBF = sum(C_i * x_i) / sum(C_i)
          while retaining the unbiased peak scale confidence `max(C_i)`.
        - Drops chopped SAHI quadrant tile fragments that fall mostly inside an existing same-class
          global detection (`IoS >= 0.65`, or `IoS >= 0.50` when truncated along a 2x2 tile seam
          at `0.39`/`0.61`) so zoomed tiles add recall on missed objects without duplicating bowls.
        - Only suppresses cross-class overlaps at `IoU >= 0.80` for known semantically exclusive
          conflict pairs so stacked/adjacent distinct ingredients are never erased.
        """
        if len(global_preds) + len(tile_preds) <= 1:
            return [*global_preds, *tile_preds]

        def _box_iou(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> float:
            ix1 = max(a[0], b[0])
            iy1 = max(a[1], b[1])
            ix2 = min(a[2], b[2])
            iy2 = min(a[3], b[3])
            inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
            if inter <= 0.0:
                return 0.0
            area_a = max(0.0, a[2] - a[0]) * max(0.0, a[3] - a[1])
            area_b = max(0.0, b[2] - b[0]) * max(0.0, b[3] - b[1])
            union = area_a + area_b - inter
            return inter / union if union > 0.0 else 0.0

        def _containment(inner: tuple[float, float, float, float], outer: tuple[float, float, float, float]) -> float:
            ix1 = max(inner[0], outer[0])
            iy1 = max(inner[1], outer[1])
            ix2 = min(inner[2], outer[2])
            iy2 = min(inner[3], outer[3])
            inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
            area_in = max(1e-6, (inner[2] - inner[0]) * (inner[3] - inner[1]))
            return inter / area_in

        def _touches_sahi_seam(box: tuple[float, float, float, float]) -> bool:
            # 2x2 SAHI quadrant overlap=0.22 places internal tile cut boundaries near 0.39 and 0.61
            return any(
                abs(coord - seam) <= 0.025
                for coord in box
                for seam in (0.39, 0.61)
            )

        # Step 1: Class-wise Weighted Boxes Fusion (WBF), seeding from un-sliced global boxes first
        by_class_global: dict[int, list[RawBoxPrediction]] = {}
        by_class_tile: dict[int, list[RawBoxPrediction]] = {}
        all_class_ids: set[int] = set()
        for pred in global_preds:
            by_class_global.setdefault(pred.class_id, []).append(pred)
            all_class_ids.add(pred.class_id)
        for pred in tile_preds:
            by_class_tile.setdefault(pred.class_id, []).append(pred)
            all_class_ids.add(pred.class_id)

        wbf_fused: list[RawBoxPrediction] = []
        for cls_id in sorted(all_class_ids):
            ordered_global = sorted(
                by_class_global.get(cls_id, ()),
                key=lambda p: p.confidence,
                reverse=True,
            )
            ordered_tile = sorted(
                by_class_tile.get(cls_id, ()),
                key=lambda p: p.confidence,
                reverse=True,
            )
            # Each cluster: [members, weighted_xyxy, weight_sum, max_conf, has_global]
            clusters: list[tuple[list[RawBoxPrediction], tuple[float, float, float, float], float, float, bool]] = []

            def _wbf_merge_or_add(cand: RawBoxPrediction, *, is_tile: bool) -> None:
                c_box = (cand.x1, cand.y1, cand.x2, cand.y2)
                c_w = max(1e-6, float(cand.confidence))
                best_idx = -1
                best_iou = 0.0

                for idx, (_members, rep_box, _w_sum, _m_conf, _has_g) in enumerate(clusters):
                    iou_val = _box_iou(c_box, rep_box)
                    if iou_val >= iou_threshold and iou_val > best_iou:
                        best_iou = iou_val
                        best_idx = idx

                if best_idx >= 0:
                    members, _rep_box, prev_w_sum, prev_max_conf, prev_has_g = clusters[best_idx]
                    members.append(cand)
                    new_w_sum = prev_w_sum + c_w
                    fx1 = sum(max(1e-6, m.confidence) * m.x1 for m in members) / new_w_sum
                    fy1 = sum(max(1e-6, m.confidence) * m.y1 for m in members) / new_w_sum
                    fx2 = sum(max(1e-6, m.confidence) * m.x2 for m in members) / new_w_sum
                    fy2 = sum(max(1e-6, m.confidence) * m.y2 for m in members) / new_w_sum
                    clusters[best_idx] = (
                        members,
                        (fx1, fy1, fx2, fy2),
                        new_w_sum,
                        max(prev_max_conf, float(cand.confidence)),
                        prev_has_g or (not is_tile),
                    )
                    return

                if is_tile:
                    ios_limit = 0.50 if _touches_sahi_seam(c_box) else 0.65
                    is_chopped_fragment = any(
                        (_containment(c_box, rep_box) >= ios_limit)
                        or (has_g and _containment(rep_box, c_box) >= 0.78)
                        for _members, rep_box, _w_sum, _m_conf, has_g in clusters
                    )
                    if is_chopped_fragment:
                        return

                clusters.append(([cand], c_box, c_w, float(cand.confidence), not is_tile))

            for cand in ordered_global:
                _wbf_merge_or_add(cand, is_tile=False)
            for cand in ordered_tile:
                _wbf_merge_or_add(cand, is_tile=True)

            for _members, rep_box, _w_sum, max_conf, _has_g in clusters:
                wbf_fused.append(
                    RawBoxPrediction(
                        class_id=cls_id,
                        confidence=round(min(1.0, max(0.0, max_conf)), 5),
                        x1=round(min(1.0, max(0.0, rep_box[0])), 5),
                        y1=round(min(1.0, max(0.0, rep_box[1])), 5),
                        x2=round(min(1.0, max(0.0, rep_box[2])), 5),
                        y2=round(min(1.0, max(0.0, rep_box[3])), 5),
                        normalized=True,
                    )
                )

        # Step 2: Targeted cross-class suppression ONLY at IoU >= 0.80 for known conflict pairs
        wbf_fused.sort(key=lambda p: p.confidence, reverse=True)
        kept: list[RawBoxPrediction] = []
        for cand in wbf_fused:
            c_box = (cand.x1, cand.y1, cand.x2, cand.y2)
            conflict_set = _CROSS_CLASS_CONFLICT_MAP.get(cand.class_id, frozenset())
            suppressed = False
            for existing in kept:
                if cand.class_id == existing.class_id:
                    continue
                if existing.class_id not in conflict_set:
                    continue
                e_box = (existing.x1, existing.y1, existing.x2, existing.y2)
                if _box_iou(c_box, e_box) >= cross_class_iou_threshold:
                    suppressed = True
                    break
            if not suppressed:
                kept.append(cand)
        return kept

    # ==========================================================================
    # THUẬT TOÁN: Suy luận Tiến YOLO Đa Tỷ Lệ (Global + SAHI 2x2 Batch Tiling + WBF)
    # - Chạy Pass 1 toàn ảnh ở độ phân giải thích ứng (`640`/`832`) với `agnostic_nms=False`, `iou=0.60`.
    # - Với ảnh lớn phức tạp (`>= 720px`) có dưới 6 lớp tự tin cao, chạy thêm 1 lô 4 lát cắt
    #   góc chồng lấp 22% (`SAHI 2x2 Quadrant Batch`), chiếu ngược tọa độ về `[0, 1]` và hợp nhất
    #   bằng Class-wise Weighted Boxes Fusion (không cộng tay +0.04, không xóa hộp nhỏ < 0.0095).
    # ==========================================================================
    def predict_raw(
        self,
        rgb_image: np.ndarray,
        *,
        confidence_threshold: float,
    ) -> list[RawBoxPrediction]:
        """Execute forward pass and return raw normalized predictions."""
        self.load()
        with self._predict_lock:
            if self._pt_adapter is not None:
                return self._pt_adapter.predict(
                    rgb_image, conf=confidence_threshold
                )
            # Ultralytics interprets NumPy ndarrays as OpenCV BGR; convert RGB -> BGR.
            bgr_image = (
                np.ascontiguousarray(rgb_image[:, :, ::-1])
                if rgb_image.ndim == 3 and rgb_image.shape[2] == 3
                else rgb_image
            )
            h = int(bgr_image.shape[0]) if bgr_image.ndim >= 2 else 640
            w = int(bgr_image.shape[1]) if bgr_image.ndim >= 2 else 640
            raw_imgsz = os.getenv("YOLO_INFERENCE_IMGSZ", "").strip()
            imgsz = (
                max(320, int(raw_imgsz))
                if raw_imgsz.isdigit()
                else (832 if max(h, w) >= 512 else 640)
            )
            tiling_env = os.getenv("YOLO_ENABLE_SAHI_TILING", "true").strip().lower()
            enable_tiling = tiling_env not in {"0", "false", "no", "off"}
            inference_ctx = (
                self._torch.inference_mode()
                if self._torch is not None
                else nullcontext()
            )
            with inference_ctx:
                results = self._model.predict(
                    source=bgr_image,
                    conf=confidence_threshold,
                    imgsz=imgsz,
                    iou=0.60,
                    agnostic_nms=False,
                    verbose=False,
                )
                global_preds = self._extract_result_boxes(results[0] if results else None)

                confident_classes = {
                    p.class_id for p in global_preds if p.confidence >= 0.78
                }
                tile_preds: list[RawBoxPrediction] = []
                if (
                    enable_tiling
                    and bgr_image.ndim == 3
                    and h >= 480
                    and w >= 480
                    and max(h, w) >= 720
                    and len(confident_classes) < 6
                ):
                    tile_windows = (
                        (0, 0, int(round(w * 0.61)), int(round(h * 0.61))),
                        (int(round(w * 0.39)), 0, w, int(round(h * 0.61))),
                        (0, int(round(h * 0.39)), int(round(w * 0.61)), h),
                        (int(round(w * 0.39)), int(round(h * 0.39)), w, h),
                    )
                    tile_crops = [
                        np.ascontiguousarray(bgr_image[y0:y1, x0:x1])
                        for x0, y0, x1, y1 in tile_windows
                    ]
                    tile_conf = max(float(confidence_threshold), 0.28)
                    tile_results = self._model.predict(
                        source=tile_crops,
                        conf=tile_conf,
                        imgsz=640,
                        iou=0.60,
                        agnostic_nms=False,
                        verbose=False,
                    )
                    for (x0, y0, x1, y1), t_res in zip(
                        tile_windows, tile_results or (), strict=False
                    ):
                        tw = max(1, x1 - x0)
                        th = max(1, y1 - y0)
                        for tp in self._extract_result_boxes(t_res):
                            tp_area = max(0.0, tp.x2 - tp.x1) * max(0.0, tp.y2 - tp.y1)
                            if tp_area >= 0.78:
                                continue
                            touches_inner_seam = (
                                (x0 > 0 and tp.x1 <= 0.012)
                                or (x1 < w and tp.x2 >= 0.988)
                                or (y0 > 0 and tp.y1 <= 0.012)
                                or (y1 < h and tp.y2 >= 0.988)
                            )
                            gx1 = max(0.0, min(1.0, (x0 + tp.x1 * tw) / float(w)))
                            gy1 = max(0.0, min(1.0, (y0 + tp.y1 * th) / float(h)))
                            gx2 = max(0.0, min(1.0, (x0 + tp.x2 * tw) / float(w)))
                            gy2 = max(0.0, min(1.0, (y0 + tp.y2 * th) / float(h)))
                            gw = gx2 - gx1
                            gh = gy2 - gy1
                            if gw < 0.015 or gh < 0.015:
                                continue
                            if gw * gh < 0.0028 and tp.confidence < 0.50:
                                continue
                            if touches_inner_seam and min(gw, gh) < 0.045:
                                continue
                            tile_preds.append(
                                RawBoxPrediction(
                                    class_id=tp.class_id,
                                    confidence=tp.confidence,
                                    x1=round(gx1, 5),
                                    y1=round(gy1, 5),
                                    x2=round(gx2, 5),
                                    y2=round(gy2, 5),
                                    normalized=True,
                                )
                            )

        return self._fuse_multiscale_predictions(global_preds, tile_preds)


class _CallableBackendAdapter:
    """Internal adapter allowing plain callables `(rgb_image, conf) -> boxes` in tests."""

    def __init__(
        self, fn: Callable[[np.ndarray, float], Sequence[RawBoxPrediction]]
    ) -> None:
        self._fn = fn

    def load(self) -> None:
        return None

    def predict_raw(
        self,
        rgb_image: np.ndarray,
        *,
        confidence_threshold: float,
    ) -> Sequence[RawBoxPrediction]:
        return self._fn(rgb_image, confidence_threshold)
