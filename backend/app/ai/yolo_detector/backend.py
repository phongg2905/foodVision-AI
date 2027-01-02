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


class UltralyticsYOLOBackend:
    """Lazy-loading YOLO inference adapter supporting Ultralytics and PyTorch `.pt` weights."""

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
    ) -> list[RawBoxPrediction]:
        """Fuse global + SAHI tile boxes with multi-scale consensus boost and agnostic NMS."""
        if not tile_preds and len(global_preds) <= 1:
            return global_preds

        def _box_iou(a: RawBoxPrediction, b: RawBoxPrediction) -> float:
            ix1 = max(a.x1, b.x1)
            iy1 = max(a.y1, b.y1)
            ix2 = min(a.x2, b.x2)
            iy2 = min(a.y2, b.y2)
            iw = max(0.0, ix2 - ix1)
            ih = max(0.0, iy2 - iy1)
            inter = iw * ih
            if inter <= 0.0:
                return 0.0
            area_a = max(0.0, a.x2 - a.x1) * max(0.0, a.y2 - a.y1)
            area_b = max(0.0, b.x2 - b.x1) * max(0.0, b.y2 - b.y1)
            union = area_a + area_b - inter
            return inter / union if union > 0.0 else 0.0

        boosted_global: list[RawBoxPrediction] = []
        for g_pred in global_preds:
            has_tile_agreement = any(
                t_pred.class_id == g_pred.class_id and _box_iou(g_pred, t_pred) >= 0.45
                for t_pred in tile_preds
            )
            if has_tile_agreement:
                boosted_global.append(
                    RawBoxPrediction(
                        class_id=g_pred.class_id,
                        confidence=min(0.98, round(g_pred.confidence + 0.04, 5)),
                        x1=g_pred.x1,
                        y1=g_pred.y1,
                        x2=g_pred.x2,
                        y2=g_pred.y2,
                        normalized=True,
                    )
                )
            else:
                boosted_global.append(g_pred)

        candidates = sorted(
            [*boosted_global, *tile_preds],
            key=lambda p: p.confidence,
            reverse=True,
        )
        strong_classes = {
            p.class_id
            for p in candidates
            if p.confidence >= 0.65 and (p.x2 - p.x1) * (p.y2 - p.y1) >= 0.008
        }
        kept: list[RawBoxPrediction] = []
        for cand in candidates:
            area_c = max(1e-6, (cand.x2 - cand.x1) * (cand.y2 - cand.y1))
            if (
                cand.class_id in strong_classes
                and area_c < 0.0095
                and cand.confidence < 0.62
            ):
                continue
            suppressed = False
            for existing in kept:
                area_e = max(1e-6, (existing.x2 - existing.x1) * (existing.y2 - existing.y1))
                iou_val = _box_iou(cand, existing)
                if iou_val > iou_threshold:
                    suppressed = True
                    break
                ix1 = max(cand.x1, existing.x1)
                iy1 = max(cand.y1, existing.y1)
                ix2 = min(cand.x2, existing.x2)
                iy2 = min(cand.y2, existing.y2)
                inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
                contain_ratio = inter / area_c
                if cand.class_id == existing.class_id and (
                    iou_val >= 0.40 or contain_ratio >= 0.68
                ):
                    suppressed = True
                    break
                if (
                    cand.class_id != existing.class_id
                    and area_e <= 0.55
                    and (
                        iou_val >= 0.55
                        or (contain_ratio >= 0.78 and area_c >= 0.30 * area_e)
                    )
                    and existing.confidence >= max(0.65, cand.confidence + 0.15)
                ):
                    suppressed = True
                    break
            if not suppressed:
                kept.append(cand)
        return kept

    # ==========================================================================
    # THUẬT TOÁN: Suy luận Tiến YOLO Đa Tỷ Lệ (Global + SAHI 2x2 Batch Tiling)
    # - Chạy Pass 1 toàn ảnh ở độ phân giải thích ứng (`640`/`960`) kèm `agnostic_nms`.
    # - Với ảnh lớn phức tạp (`>= 720px`) có dưới 6 lớp tự tin cao, chạy thêm 1 lô 4 lát cắt
    #   góc chồng lấp 22% (`SAHI 2x2 Quadrant Batch`), chiếu ngược tọa độ về `[0, 1]`,
    #   thưởng điểm đồng thuận đa tỷ lệ và hợp nhất bằng NMS toàn cục (100% model tự train).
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
                    iou=0.55,
                    agnostic_nms=True,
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
                        iou=0.55,
                        agnostic_nms=True,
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
