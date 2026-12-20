"""Vision AI Detection Endpoint (`POST /api/v1/ai/detect`) — TP 01, TP 02, TP 14 (`ADR-010`, `ADR-013`).

Implements Card #20 (`[GD3 - TP01, TP02, TP14]`):
- Validates upload size (`413 IMAGE_TOO_LARGE`), binary magic bytes (`415 UNSUPPORTED_IMAGE_TYPE`),
  minimum dimensions `< 64x64` / corrupt stream (`422 INVALID_IMAGE`).
- Enforces `save_history=true` authentication (`401 UNAUTHORIZED` for Guest, `SEC-02`, `TC-20`).
- Auto-rotates pixels via `EXIF Orientation` and strips all `EXIF/GPS` metadata in RAM (`TC-43`).
- Runs YOLO detection + Class-wise NMS (`MATH-01`) + `ai_labels` mapping (`category != 'pantry'`),
  bounded by `asyncio.Semaphore(MAX_CONCURRENT_INFERENCES)` and `INFERENCE_TIMEOUT_SECONDS` (`504`).
- Deduplicates `suggested_ingredients` by `max_confidence` (`TC-07`) and splits into
  `clear_ingredients` (`confidence >= 0.80`) and `uncertain_ingredients` (`confidence < 0.80`)
  per `PR #11` (`ADR-013` `v1.1.0`).
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Iterator
from contextlib import contextmanager
import logging
import os
from pathlib import Path
import threading
import time
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.ai.clip_fallback import (
    ConfirmationReason,
    FallbackStatus,
    KBCandidateIngredient,
    get_clip_fallback_service,
)
from app.ai.image_processor import ProcessedImage, preprocess_uploaded_image
from app.ai.yolo_detector import (
    BoundingBox,
    DetectedIngredientItem,
    IngredientDetectionResult,
    LabelMappingEntry,
    YOLODetector,
    compute_iou,
)
from app.ai.yolo_detector.calibration import (
    build_calibrator_from_env,
    load_calibrator_from_artifact,
)
from app.core.auth import get_optional_user_id, get_required_admin_id
from app.core.config import Settings, get_settings
from app.core.database import AIModelRecord, CatalogRepository, get_catalog_repo
from app.core.errors import AppError, ErrorCode
from app.schemas.ai import DetectResponse, SuggestedIngredient

router = APIRouter(tags=["AI"])
logger = logging.getLogger(__name__)

_inference_semaphore: asyncio.Semaphore | None = None
_semaphore_limit: int | None = None
_detector_cache_lock = threading.Lock()
_cached_detector_key: tuple[Any, ...] | None = None
_cached_detector: YOLODetector | None = None


# THUẬT TOÁN: Giới hạn số lượng tác vụ suy luận AI đồng thời bằng Semaphore (`OPS-03`, `NFR-14`)
def _get_inference_semaphore(max_concurrent: int) -> asyncio.Semaphore:
    global _inference_semaphore, _semaphore_limit
    limit = max(1, int(max_concurrent))
    if _inference_semaphore is None or _semaphore_limit != limit:
        _inference_semaphore = asyncio.Semaphore(limit)
        _semaphore_limit = limit
    return _inference_semaphore


# THUẬT TOÁN: Bộ nhớ đệm đối tượng YOLODetector ấm đa luồng (Warm Model Singleton Cache)
# - Khóa bộ đệm theo tổ hợp (model_id, version, artifact_path, mtime_ns, ngưỡng conf/review, bảng nhãn).
# - Tránh nạp lại trọng số `.pt` từ đĩa và khởi tạo lại ThreadPoolExecutor trên từng HTTP request (`PERF-01`).
# - Khi Admin kích hoạt/rollback phiên bản model mới hoặc tệp trọng số thay đổi, tự động đóng an toàn
#   detector cũ trước khi hoán đổi sang detector mới (`TC-29`, `BR-02`, `BR-12`).
@contextmanager
def default_detector_context(
    active_model: AIModelRecord,
    cfg: Settings,
) -> Iterator[YOLODetector]:
    global _cached_detector_key, _cached_detector

    mapping: dict[int, LabelMappingEntry] = {}
    mapping_sig: list[tuple[int, str, str, str]] = []
    for idx, lbl in sorted(active_model.labels_by_index.items()):
        if lbl.category == "pantry" or not lbl.is_active:
            continue
        mapping[idx] = LabelMappingEntry(
            class_index=idx,
            class_name=lbl.class_name,
            ingredient_id=UUID(lbl.ingredient_id),
            ingredient_name_vi=lbl.ingredient_name_vi,
            is_pantry=False,
            is_active=True,
            category=lbl.category,
        )
        mapping_sig.append((idx, lbl.class_name, lbl.ingredient_id, lbl.category))

    if not mapping:
        raise AppError(
            status_code=503,
            code=ErrorCode.MODEL_NOT_READY,
            message="Mô hình AI active chưa có bảng ánh xạ nhãn hợp lệ.",
            details={"reason": "empty_valid_label_mapping"},
        )

    artifact_raw = active_model.artifact_ref or cfg.model_artifact_path
    artifact_mtime_ns = 0
    if artifact_raw:
        cand_path = Path(str(artifact_raw))
        if not cand_path.is_absolute():
            backend_rel = Path(__file__).resolve().parents[3] / cand_path
            if backend_rel.exists():
                cand_path = backend_rel
        if cand_path.exists():
            artifact_mtime_ns = cand_path.stat().st_mtime_ns

    calibrator = (
        build_calibrator_from_env()
        if os.getenv("CALIBRATION_METHOD", "").strip()
        else load_calibrator_from_artifact()
    )
    cal_sig = (
        calibrator.method_name,
        getattr(calibrator, "temperature", None),
        calibrator.is_calibrated,
    )

    timeout_ms = max(100, int(cfg.inference_timeout_seconds * 1000))
    cache_key = (
        active_model.id,
        active_model.version,
        str(artifact_raw),
        artifact_mtime_ns,
        round(float(active_model.confidence_threshold), 6),
        round(float(active_model.review_threshold), 6),
        timeout_ms,
        int(cfg.min_image_dimension),
        cal_sig,
        tuple(mapping_sig),
    )

    old_detector: YOLODetector | None = None
    with _detector_cache_lock:
        if _cached_detector is None or _cached_detector_key != cache_key:
            new_detector = YOLODetector(
                artifact_path=artifact_raw,
                model_version=active_model.version,
                confidence_threshold=active_model.confidence_threshold,
                review_threshold=active_model.review_threshold,
                timeout_ms=timeout_ms,
                min_image_dimension=cfg.min_image_dimension,
                nms_iou_threshold=0.50,
                class_mapping=mapping,
                calibrator=calibrator,
            )
            old_detector = _cached_detector
            _cached_detector = new_detector
            _cached_detector_key = cache_key
        detector = _cached_detector

    if old_detector is not None:
        old_detector.close()

    yield detector


def warmup_active_detector(
    repo: CatalogRepository | None = None,
    cfg: Settings | None = None,
) -> bool:
    """Preload active YOLO weights and local OpenCLIP text embeddings into warm cache."""
    try:
        effective_cfg = cfg or get_settings()
        effective_repo = repo or get_catalog_repo()
        active_model = effective_repo.get_active_ai_model()
        if active_model is None or not active_model.labels_by_index:
            return False
        with default_detector_context(active_model, effective_cfg) as detector:
            detector.load()
            detector.detect(__import__("numpy").zeros((64, 64, 3), dtype="uint8"))
        if effective_cfg.enable_clip_fallback:
            clip_svc = get_clip_fallback_service()
            if str(getattr(clip_svc, "model_source", "")).startswith("open_clip:"):
                kb_cands = _build_kb_candidates(effective_repo)
                dummy_rgb = ProcessedImage(
                    rgb_array=__import__("numpy").zeros((64, 64, 3), dtype="uint8"),
                    width=64,
                    height=64,
                    mime_type="image/jpeg",
                    exif_orientation=1,
                )
                clip_svc.suggest(
                    dummy_rgb,
                    candidates=kb_cands,
                    requested_by_backend=True,
                )
        return True
    except Exception as exc:
        logger.info("Skipped YOLO startup warmup (%s).", type(exc).__name__)
        return False


DetectorFactory = Callable[[AIModelRecord, Settings], Any]


def get_detector_factory() -> DetectorFactory:
    """Dependency returning the context-manager factory for `YOLODetector`."""
    return default_detector_context


def get_clip_service() -> Any:
    """Dependency returning the controlled CLIP fallback service."""
    return get_clip_fallback_service()


_SLUG_EN_FALLBACK_MAP: dict[str, str] = {
    "ca-chua": "tomato",
    "trung-ga": "chicken egg",
    "dau-hu": "tofu bean curd",
    "thit-ba-chi": "raw pork belly",
    "hanh-la": "green scallion spring onion",
    "khoai-tay": "potato",
    "ca-rot": "carrot",
    "hanh-tay": "onion",
    "toi": "garlic",
    "ot": "red chili pepper",
    "dua-leo": "cucumber",
    "bap-cai": "green cabbage",
    "bong-cai-xanh": "broccoli",
    "nam": "fresh mushroom",
    "thit-ga-song": "raw chicken meat",
    "thit-heo-song": "raw pork meat",
    "tom": "raw shrimp prawn",
    "ca-nguyen-con": "whole raw fish",
    "gung": "fresh ginger root",
    "ot-chuong": "bell pepper",
    "bap-ngot": "sweet corn",
    "thit-bo": "raw beef meat",
    "rau-muong": "water spinach morning glory greens",
    "gia-do": "mung bean sprouts",
    "mi-y": "spaghetti pasta noodles",
    "bo-lat": "unsalted butter block",
    "sa": "lemongrass stalks",
    "chanh": "fresh lime lemon",
    "nghe": "fresh turmeric root",
    "hanh-tim": "purple shallot",
    "ngo-ri": "fresh cilantro coriander leaves",
    "dau-phong": "peanuts groundnuts",
    "sua-tuoi": "fresh milk",
    "pho-mai": "cheese",
    "banh-mi": "bread loaf baguette",
    "cua-dong": "freshwater field crab",
    "mong-toi": "malabar spinach greens",
    "rau-day": "jute mallow greens",
    "muop-huong": "sponge gourd luffa",
    "cai-thia": "bok choy chinese cabbage",
    "bi-do": "pumpkin squash",
    "khoai-lang": "sweet potato",
    "dau-que": "green string beans",
    "muc-tuoi": "raw squid calamari",
    "ngao": "fresh clams",
    "ca-hoi": "raw salmon fillet",
    "bun-tuoi": "fresh rice vermicelli noodles",
    "pho-banh": "flat rice noodles",
    "me-chua": "tamarind pulp",
    "nam-huong": "shiitake mushroom",
    "nam-kim-cham": "enoki mushroom",
    "trung-cut": "quail eggs",
    "su-hao": "kohlrabi",
    "ca-tim": "eggplant aubergine",
    "rau-cai-ngot": "choy sum sweet mustard greens",
    "suon-heo": "raw pork ribs",
    "banh-mi-burger": "hamburger bun bread",
    "bi-dao": "winter melon wax gourd",
    "la-chanh": "kaffir lime leaves",
    "pho-mai-cheddar": "cheddar cheese slices",
    "xa-lach": "fresh green lettuce",
}


def _extract_english_alias(aliases: list[str], slug: str) -> str | None:
    """Pick the most descriptive ASCII English alias for non-YOLO KB ingredients (e.g., 'field crab')."""
    mapped = _SLUG_EN_FALLBACK_MAP.get(slug.strip().lower())
    if mapped:
        return mapped
    ascii_aliases = [
        al.strip()
        for al in aliases
        if al and all(ord(ch) < 128 for ch in al) and any(ch.isalpha() for ch in al)
    ]
    if ascii_aliases:
        ascii_aliases.sort(key=lambda s: (-len(s.split()), -len(s)))
        return ascii_aliases[0]
    if slug and all(ord(ch) < 128 for ch in slug):
        return slug.replace("-", " ")
    return None


# THUẬT TOÁN: Xây dựng Tập Ứng viên Đóng Song ngữ cho CLIP/VLM Fallback (`TP 02`, `BR-12`)
# Cơ chế: Lấy 100% nguyên liệu chính đang hoạt động (`category != 'pantry'`), sinh bộ prompt chuẩn
#         tiếng Anh + tiếng Việt từ nhãn YOLO `ai_labels` hoặc alias tiếng Anh (`field crab`, `beef`, ...)
#         để OpenCLIP/VLM nhận diện chính xác cả các nguyên liệu ngoài 20 lớp YOLO như Cua đồng.
# Độ phức tạp: Time O(N_ing), Space O(N_ing).
def _build_kb_candidates(repo: CatalogRepository) -> list[KBCandidateIngredient]:
    active_ings, _ = repo.list_active_ingredients(
        exclude_pantry=True, limit=200, offset=0
    )
    en_by_ing_id: dict[str, str] = {}
    active_model = repo.get_active_ai_model()
    if active_model is not None:
        for lbl in active_model.labels_by_index.values():
            en_by_ing_id[str(lbl.ingredient_id)] = lbl.class_name.replace("_", " ")

    candidates: list[KBCandidateIngredient] = []
    for ing in active_ings:
        slug_key = ing.slug.strip().lower()
        en_name = (
            _SLUG_EN_FALLBACK_MAP.get(slug_key)
            or en_by_ing_id.get(str(ing.id))
            or _extract_english_alias(ing.aliases, ing.slug)
        )
        prompts: tuple[str, ...]
        if en_name:
            prompts = (
                f"a photo of raw {en_name}",
                f"fresh {en_name} food ingredient in kitchen",
                en_name,
                ing.name_vi,
            )
        else:
            prompts = (f"fresh {ing.name_vi} food ingredient", ing.name_vi)
        candidates.append(
            KBCandidateIngredient(
                ingredient_id=UUID(ing.id),
                name_vi=ing.name_vi,
                slug=ing.slug,
                name_en=en_name,
                category=ing.category,
                is_active=ing.is_active,
                aliases=tuple(ing.aliases),
                prompts=prompts,
            )
        )
    return candidates


def _reconcile_vlm_spatial_detections(
    result: IngredientDetectionResult,
    fb_res: Any,
    repo: CatalogRepository,
    *,
    capped_ceiling: float,
    review_threshold: float,
) -> bool:
    """Reconcile uncertain YOLO boxes against VLM 2D spatial boxes via IoU (`MATH-01`)."""
    if getattr(fb_res, "status", None) != FallbackStatus.SUGGESTED or not getattr(
        fb_res, "candidates", None
    ):
        return False

    grounded_cands = [
        c for c in fb_res.candidates if getattr(c, "bbox", None) is not None
    ]
    if not grounded_cands:
        return False

    yolo_meta_by_ing_id: dict[UUID, tuple[int, str]] = {}
    active_model = repo.get_active_ai_model()
    if active_model is not None:
        for idx, lbl in active_model.labels_by_index.items():
            yolo_meta_by_ing_id[UUID(lbl.ingredient_id)] = (idx, lbl.class_name)

    vlm_all_ids = {c.ingredient_id for c in fb_res.candidates}
    vlm_grounded_ids = {c.ingredient_id for c in grounded_cands}
    reconciled: list[DetectedIngredientItem] = []
    changed = False

    for det in result.detections:
        eff_conf = (
            det.calibrated_confidence
            if getattr(det, "is_calibrated", False)
            else det.confidence
        )
        if not det.needs_confirmation and eff_conf >= review_threshold:
            reconciled.append(det)
            continue

        best_iou = 0.0
        best_cand: Any = None
        for cand in grounded_cands:
            c_box = BoundingBox(
                x1=cand.bbox[0],
                y1=cand.bbox[1],
                x2=cand.bbox[2],
                y2=cand.bbox[3],
            )
            iou_val = compute_iou(det.bounding_box, c_box)
            if iou_val > best_iou:
                best_iou = iou_val
                best_cand = cand

        if best_cand is not None and best_iou >= 0.25:
            if best_cand.ingredient_id != det.ingredient_id:
                cls_id, cls_name = yolo_meta_by_ing_id.get(
                    best_cand.ingredient_id,
                    (det.class_id, best_cand.slug or det.label),
                )
                safe_score = min(
                    round(max(0.01, float(best_cand.similarity)), 4),
                    capped_ceiling,
                )
                reconciled.append(
                    DetectedIngredientItem(
                        class_id=cls_id,
                        label=cls_name,
                        confidence=safe_score,
                        calibrated_confidence=safe_score,
                        is_calibrated=False,
                        bounding_box=det.bounding_box,
                        model_version=det.model_version,
                        needs_confirmation=True,
                        confirmation_status="needs_confirmation",
                        ingredient_id=best_cand.ingredient_id,
                        ingredient_name_vi=best_cand.name_vi,
                    )
                )
                changed = True
            else:
                reconciled.append(det)
        elif (
            det.ingredient_id in vlm_all_ids
            and det.ingredient_id not in vlm_grounded_ids
        ):
            reconciled.append(det)
        else:
            # Uncertain YOLO box (< 0.80) does not overlap any VLM-grounded food item (OOD false positive)
            changed = True

    for idx_v, cand in enumerate(grounded_cands):
        c_box = BoundingBox(
            x1=cand.bbox[0],
            y1=cand.bbox[1],
            x2=cand.bbox[2],
            y2=cand.bbox[3],
        )
        already_covered = any(
            (
                existing.ingredient_id == cand.ingredient_id
                and compute_iou(existing.bounding_box, c_box) >= 0.20
            )
            or (
                not existing.needs_confirmation
                and compute_iou(existing.bounding_box, c_box) >= 0.55
            )
            for existing in reconciled
        )
        if already_covered:
            continue

        cls_id, cls_name = yolo_meta_by_ing_id.get(
            cand.ingredient_id,
            (100 + idx_v, cand.slug or "kb_assisted"),
        )
        safe_score = min(
            round(max(0.01, float(cand.similarity)), 4),
            capped_ceiling,
        )
        reconciled.append(
            DetectedIngredientItem(
                class_id=cls_id,
                label=cls_name,
                confidence=safe_score,
                calibrated_confidence=safe_score,
                is_calibrated=False,
                bounding_box=c_box,
                model_version=result.model_version,
                needs_confirmation=True,
                confirmation_status="needs_confirmation",
                ingredient_id=cand.ingredient_id,
                ingredient_name_vi=cand.name_vi,
            )
        )
        changed = True

    if changed:
        reconciled.sort(
            key=lambda d: (-d.calibrated_confidence, -d.confidence, d.class_id)
        )
        result.detections = reconciled
    return changed


# THUẬT TOÁN: Kích hoạt 2 Nhánh Có kiểm soát CLIP/VLM Fallback — Cắt Vùng BBox & Toàn Ảnh (`TP 02`, `MATH-01`)
# Cơ chế:
#   - Nhánh 1 (Có hộp YOLO yếu `needs_confirmation=True`): chọn tối đa `max_crops=3` vùng bbox tin cậy thấp nhất,
#     truyền `bbox=det.bbox` + `yolo_prediction=det` để `crop_region_from_bbox` cắt vùng vật thể có padding 10–15%
#     trước khi đánh giá bằng CLIP/VLM (tránh nhiễu bối cảnh trong ảnh nhiều nguyên liệu).
#   - Nhánh 2 (Không có phát hiện YOLO, ví dụ ảnh Cua đồng / Thịt bò / Rau muống): đánh giá toàn ảnh trên tập đóng KB.
#   - Mọi điểm gợi ý từ fallback đều bị kẹp <= `review_threshold - 0.01` để bắt buộc HITL (`ADR-013`).
# Độ phức tạp: Time O(min(3, |D_weak|) * T_clip), Space O(|KB|).
def run_clip_fallback_if_enabled(
    clip_service: Any,
    processed: ProcessedImage,
    result: IngredientDetectionResult,
    repo: CatalogRepository,
    *,
    review_threshold: float = 0.80,
    max_crops: int = 6,
    cancel_event: threading.Event | None = None,
) -> list[Any]:
    candidates = _build_kb_candidates(repo)
    if not candidates:
        return []

    confident_ids = {
        s.ingredient_id
        for s in result.suggested_ingredients
        if s.max_confidence >= review_threshold
    }
    weak_detections = sorted(
        (d for d in result.detections if d.needs_confirmation),
        key=lambda d: (
            d.ingredient_id in confident_ids,
            d.calibrated_confidence
            if getattr(d, "is_calibrated", False)
            else d.confidence,
        ),
    )
    confident_count = len(confident_ids)
    has_confident_yolo = confident_count > 0
    model_source = str(getattr(clip_service, "model_source", "") or "")
    is_vlm_provider = model_source.startswith("vlm:")

    if is_vlm_provider:
        if confident_count >= 8 and not weak_detections:
            return []
    elif has_confident_yolo and not weak_detections:
        return []

    fallback_results: list[Any] = []
    merged_by_id: dict[UUID, SuggestedIngredient] = {
        item.ingredient_id: item for item in result.suggested_ingredients
    }
    capped_ceiling = round(max(0.01, review_threshold - 0.01), 4)
    merged_any = False

    def _merge_fallback_result(fb_res: Any) -> None:
        nonlocal merged_any
        fallback_results.append(fb_res)
        if fb_res.status == FallbackStatus.SUGGESTED and fb_res.candidates:
            for cand in fb_res.candidates:
                safe_score = min(round(max(0.01, float(cand.similarity)), 4), capped_ceiling)
                existing = merged_by_id.get(cand.ingredient_id)
                if existing is None or safe_score > existing.max_confidence:
                    merged_by_id[cand.ingredient_id] = SuggestedIngredient(
                        ingredient_id=cand.ingredient_id,
                        name_vi=cand.name_vi,
                        max_confidence=safe_score,
                    )
                    merged_any = True

    if is_vlm_provider:
        # Single full-image closed-set VLM pass recovers missed ingredients and reconciles spatial boxes
        if cancel_event is None or not cancel_event.is_set():
            fb_res = clip_service.suggest(
                processed,
                candidates=candidates,
                requested_by_backend=True,
                top_k=14,
                review_threshold=review_threshold,
            )
            if cancel_event is None or not cancel_event.is_set():
                boxes_reconciled = _reconcile_vlm_spatial_detections(
                    result,
                    fb_res,
                    repo,
                    capped_ceiling=capped_ceiling,
                    review_threshold=review_threshold,
                )
                if boxes_reconciled:
                    merged_by_id = {}
                    for det in result.detections:
                        if det.ingredient_id is None or not det.ingredient_name_vi:
                            continue
                        eff_score = (
                            det.calibrated_confidence
                            if getattr(det, "is_calibrated", False)
                            else det.confidence
                        )
                        prev = merged_by_id.get(det.ingredient_id)
                        if prev is None or eff_score > prev.max_confidence:
                            merged_by_id[det.ingredient_id] = SuggestedIngredient(
                                ingredient_id=det.ingredient_id,
                                name_vi=det.ingredient_name_vi,
                                max_confidence=round(eff_score, 4),
                            )
                    merged_any = True
                _merge_fallback_result(fb_res)
    elif weak_detections:
        # Branch 1: Local offline OpenCLIP per-bbox crop verification & relabeling
        w_val = getattr(processed, "width", 0)
        h_val = getattr(processed, "height", 0)
        is_real_photo = (
            isinstance(w_val, (int, float))
            and isinstance(h_val, (int, float))
            and min(w_val, h_val) >= 300
        )
        yolo_meta_by_ing_id: dict[UUID, tuple[int, str]] = {}
        active_model = repo.get_active_ai_model()
        if active_model is not None:
            for idx_m, lbl in active_model.labels_by_index.items():
                yolo_meta_by_ing_id[UUID(lbl.ingredient_id)] = (idx_m, lbl.class_name)

        pruned_boxes: set[int] = set()
        relabeled_boxes: dict[int, DetectedIngredientItem] = {}
        det_id_map = {id(d): i for i, d in enumerate(result.detections)}

        for det in weak_detections[: max(1, int(max_crops))]:
            if cancel_event is not None and cancel_event.is_set():
                break
            fb_res = clip_service.suggest(
                processed,
                candidates=candidates,
                yolo_prediction=det,
                bbox=getattr(det, "bounding_box", getattr(det, "bbox", None)),
                requested_by_backend=True,
                top_k=2,
                review_threshold=review_threshold,
            )
            det_idx = det_id_map.get(id(det))
            if is_real_photo and det_idx is not None:
                reasons = set(getattr(fb_res, "confirmation_reasons", ()) or ())
                if (
                    fb_res.status == FallbackStatus.UNKNOWN
                    and ConfirmationReason.OUT_OF_DISTRIBUTION in reasons
                ):
                    pruned_boxes.add(det_idx)
                    continue
                if (
                    fb_res.status == FallbackStatus.SUGGESTED
                    and fb_res.candidates
                    and fb_res.candidates[0].ingredient_id != det.ingredient_id
                    and fb_res.candidates[0].similarity >= 0.29
                ):
                    top_c = fb_res.candidates[0]
                    cls_id, cls_name = yolo_meta_by_ing_id.get(
                        top_c.ingredient_id,
                        (det.class_id, top_c.slug or det.label),
                    )
                    safe_sc = min(
                        round(max(0.01, float(top_c.similarity)), 4),
                        capped_ceiling,
                    )
                    relabeled_boxes[det_idx] = DetectedIngredientItem(
                        class_id=cls_id,
                        label=cls_name,
                        confidence=safe_sc,
                        calibrated_confidence=safe_sc,
                        is_calibrated=False,
                        bounding_box=det.bounding_box,
                        model_version=det.model_version,
                        needs_confirmation=True,
                        confirmation_status="needs_confirmation",
                        ingredient_id=top_c.ingredient_id,
                        ingredient_name_vi=top_c.name_vi,
                    )
            _merge_fallback_result(fb_res)

        if pruned_boxes or relabeled_boxes:
            updated_dets: list[DetectedIngredientItem] = []
            for idx_d, d_item in enumerate(result.detections):
                if idx_d in pruned_boxes:
                    continue
                updated_dets.append(relabeled_boxes.get(idx_d, d_item))
            result.detections = updated_dets
            merged_by_id = {}
            for d_item in result.detections:
                if d_item.ingredient_id is None or not d_item.ingredient_name_vi:
                    continue
                eff_sc = (
                    d_item.calibrated_confidence
                    if getattr(d_item, "is_calibrated", False)
                    else d_item.confidence
                )
                prev_s = merged_by_id.get(d_item.ingredient_id)
                if prev_s is None or eff_sc > prev_s.max_confidence:
                    merged_by_id[d_item.ingredient_id] = SuggestedIngredient(
                        ingredient_id=d_item.ingredient_id,
                        name_vi=d_item.ingredient_name_vi,
                        max_confidence=round(eff_sc, 4),
                    )
            for fb_r in fallback_results:
                if fb_r.status == FallbackStatus.SUGGESTED and fb_r.candidates:
                    for cand in fb_r.candidates:
                        safe_sc = min(
                            round(max(0.01, float(cand.similarity)), 4),
                            capped_ceiling,
                        )
                        prev_s = merged_by_id.get(cand.ingredient_id)
                        if prev_s is None or safe_sc > prev_s.max_confidence:
                            merged_by_id[cand.ingredient_id] = SuggestedIngredient(
                                ingredient_id=cand.ingredient_id,
                                name_vi=cand.name_vi,
                                max_confidence=safe_sc,
                            )
            merged_any = True
    else:
        # Branch 2: Full-image closed-set KB search when YOLO returns 0 detections (e.g., Cua đồng)
        fb_res = clip_service.suggest(
            processed,
            candidates=candidates,
            requested_by_backend=True,
            review_threshold=review_threshold,
        )
        if cancel_event is None or not cancel_event.is_set():
            _merge_fallback_result(fb_res)

    if merged_any:
        result.suggested_ingredients = sorted(
            merged_by_id.values(),
            key=lambda s: (-s.max_confidence, s.name_vi, str(s.ingredient_id)),
        )
        result.requires_user_confirmation = True
    return fallback_results


# THUẬT TOÁN: Quy trình Nhận diện Ảnh Đa Nguyên liệu, Xoay EXIF & Phân tách HITL (`FR-03`, `FR-04`, `ADR-013`)
# 1. Kiểm tra quyền lưu lịch sử (`save_history=true` bắt buộc có Bearer JWT -> `401 UNAUTHORIZED`).
# 2. Đọc luồng byte có trần dung lượng, xác thực magic bytes, tự xoay ảnh theo `EXIF Orientation`
#    và xóa sạch mọi metadata `EXIF/GPS` trong RAM (`preprocess_uploaded_image`).
# 3. Kiểm tra kích thước tối thiểu `>= 64x64` (`422 INVALID_IMAGE` nếu ảnh quá nhỏ).
# 4. Kiểm tra mô hình AI active (`503 MODEL_NOT_READY` nếu chưa kích hoạt).
# 5. Thực thi suy luận dưới `Semaphore` và `asyncio.wait_for` (`504 INFERENCE_TIMEOUT` khi quá hạn).
# 6. Khử trùng `suggested_ingredients` theo `max_confidence` và tách thành `clear_ingredients` (>= 0.80)
#    cùng `uncertain_ingredients` (< 0.80); giải phóng toàn bộ buffer ảnh trong khối `finally`.
@router.post("/ai/detect", response_model=DetectResponse)
async def detect_ingredients(
    file: Annotated[UploadFile, File(...)],
    save_history: Annotated[bool, Form()] = False,
    user_id: Annotated[str | None, Depends(get_optional_user_id)] = None,
    cfg: Annotated[Settings, Depends(get_settings)] = None,  # type: ignore[assignment]
    repo: Annotated[CatalogRepository, Depends(get_catalog_repo)] = None,  # type: ignore[assignment]
    detector_factory: Annotated[DetectorFactory, Depends(get_detector_factory)] = None,  # type: ignore[assignment]
    clip_service: Annotated[Any, Depends(get_clip_service)] = None,
) -> DetectResponse:
    """Detect multiple non-pantry food ingredients from a single uploaded image."""
    if save_history and not user_id:
        raise AppError(
            status_code=401,
            code=ErrorCode.UNAUTHORIZED,
            message="Cần đăng nhập (Bearer token) để lưu lịch sử nhận diện (save_history=true).",
            details={"save_history": True},
        )

    raw_bytes = b""
    processed: ProcessedImage | None = None
    try:
        raw_bytes = await file.read(cfg.max_upload_bytes + 1)
        processed = preprocess_uploaded_image(
            raw_bytes,
            max_upload_bytes=cfg.max_upload_bytes,
            max_image_pixels=cfg.max_image_pixels,
        )
        if (
            processed.width < cfg.min_image_dimension
            or processed.height < cfg.min_image_dimension
        ):
            raise AppError(
                status_code=422,
                code=ErrorCode.INVALID_IMAGE,
                message=(
                    f"Kích thước ảnh sau khi xoay EXIF ({processed.width}x{processed.height}) "
                    f"nhỏ hơn ngưỡng tối thiểu {cfg.min_image_dimension}x{cfg.min_image_dimension}px."
                ),
                details={
                    "reason": "image_dimensions_too_small",
                    "width": processed.width,
                    "height": processed.height,
                    "min_dimension": cfg.min_image_dimension,
                },
            )

        active_model = repo.get_active_ai_model()
        if active_model is None or not active_model.labels_by_index:
            raise AppError(
                status_code=503,
                code=ErrorCode.MODEL_NOT_READY,
                message="Chưa có mô hình nhận diện AI ở trạng thái active.",
                details={"reason": "no_active_ai_model"},
            )

        semaphore = _get_inference_semaphore(cfg.max_concurrent_inferences)
        rgb_array = processed.rgb_array

        def _sync_infer() -> IngredientDetectionResult:
            with detector_factory(active_model, cfg) as detector:
                return detector.detect(rgb_array)

        async with semaphore:
            infer_started = time.perf_counter()
            try:
                result = await asyncio.wait_for(
                    asyncio.to_thread(_sync_infer),
                    timeout=cfg.inference_timeout_seconds,
                )
            except TimeoutError as exc:
                raise AppError(
                    status_code=504,
                    code=ErrorCode.INFERENCE_TIMEOUT,
                    message="Quá thời gian chờ suy luận ảnh từ dịch vụ AI.",
                    details={"timeout_seconds": cfg.inference_timeout_seconds},
                ) from exc

            if cfg.enable_clip_fallback and clip_service is not None:
                elapsed = time.perf_counter() - infer_started
                remaining_timeout = cfg.inference_timeout_seconds - elapsed
                if remaining_timeout <= 0.05:
                    logger.warning(
                        "Skipping CLIP/VLM fallback because remaining SLA budget is exhausted "
                        "(elapsed=%.3fs, limit=%.3fs).",
                        elapsed,
                        cfg.inference_timeout_seconds,
                    )
                else:
                    cancel_event = threading.Event()
                    try:
                        await asyncio.wait_for(
                            asyncio.to_thread(
                                run_clip_fallback_if_enabled,
                                clip_service,
                                processed,
                                result,
                                repo,
                                review_threshold=active_model.review_threshold,
                                cancel_event=cancel_event,
                            ),
                            timeout=remaining_timeout,
                        )
                    except TimeoutError:
                        cancel_event.set()
                        logger.warning(
                            "CLIP/VLM fallback timed out after %.3fs; degrading gracefully to YOLO detections.",
                            remaining_timeout,
                        )
                    except Exception as fb_exc:
                        cancel_event.set()
                        logger.warning(
                            "CLIP/VLM fallback failed (%s); degrading gracefully to YOLO detections.",
                            type(fb_exc).__name__,
                        )

        scan_uuid: UUID | None = None
        if save_history and user_id is not None:
            det_rows: list[dict[str, Any]] = []
            for d in result.detections:
                lbl = active_model.labels_by_index.get(d.class_id)
                if lbl is None:
                    continue
                det_rows.append(
                    {
                        "ai_label_id": lbl.id,
                        "confidence": d.calibrated_confidence,
                        "needs_confirmation": d.needs_confirmation,
                        "x1": d.bounding_box.x1,
                        "y1": d.bounding_box.y1,
                        "x2": d.bounding_box.x2,
                        "y2": d.bounding_box.y2,
                    }
                )
            suggested_ids = [str(s.ingredient_id) for s in result.suggested_ingredients]
            session = repo.create_scan_session(
                user_id=user_id,
                model_id=active_model.id,
                detections=det_rows,
                ingredient_ids=suggested_ids,
            )
            scan_uuid = UUID(session.id)

        return result.to_detect_response(
            scan_id=scan_uuid,
            review_threshold=active_model.review_threshold,
        )
    finally:
        del processed
        del raw_bytes
        await file.close()


# THUẬT TOÁN: Cổng Bảo vệ Môi trường Non-Production cho Endpoint Chẩn đoán VLM (`SEC-01`, `SEC-03`, `OPS-03`)
# Cơ chế: Chặn cứng truy cập vào `/ai/vlm-suggest` trên production nhằm bảo vệ hạn mức khóa API VLM.
# Độ phức tạp: Time O(1), Space O(1).
def _require_non_production_vlm(
    cfg: Annotated[Settings, Depends(get_settings)],
) -> None:
    if cfg.app_env.strip().lower() == "production":
        raise AppError(
            status_code=403,
            code="FORBIDDEN",
            message="Endpoint chẩn đoán vlm-suggest bị vô hiệu hóa trong môi trường production.",
            details={"app_env": "production"},
        )


# THUẬT TOÁN: Endpoint Kiểm thử Trực tiếp Nhánh phụ Đa phương thức CLIP/VLM (`TP 02` Diagnostics)
# - Chỉ cho phép Quản trị viên (Admin) sử dụng trong môi trường phi-production (`SEC-01`, `SEC-03`).
# - Bọc toàn bộ suy luận đa phương thức trong `asyncio.Semaphore` + `asyncio.wait_for` (`504 INFERENCE_TIMEOUT`)
#   nhằm bảo vệ SLA `PERF-01`/`OPS-03` và giải phóng bộ đệm ảnh trong khối `finally`.
# - Độ phức tạp: Time O(W * H + C_kb) cho giải mã ảnh & đánh giá ứng viên KB; Space O(W * H).
@router.post("/ai/vlm-suggest", dependencies=[Depends(_require_non_production_vlm)])
async def suggest_ingredients_vlm(
    file: Annotated[UploadFile, File(...)],
    top_k: Annotated[int, Form()] = 5,
    min_similarity: Annotated[float, Form()] = 0.25,
    _admin_id: Annotated[str, Depends(get_required_admin_id)] = None,  # type: ignore[assignment]
    cfg: Annotated[Settings, Depends(get_settings)] = None,  # type: ignore[assignment]
    repo: Annotated[CatalogRepository, Depends(get_catalog_repo)] = None,  # type: ignore[assignment]
    clip_service: Annotated[Any, Depends(get_clip_service)] = None,
) -> dict[str, Any]:
    """Run standalone Admin-only CLIP/VLM closed-set KB candidate assessment on an uploaded image."""
    raw_bytes = b""
    processed: ProcessedImage | None = None
    try:
        raw_bytes = await file.read(cfg.max_upload_bytes + 1)
        processed = preprocess_uploaded_image(
            raw_bytes,
            max_upload_bytes=cfg.max_upload_bytes,
            max_image_pixels=cfg.max_image_pixels,
        )
        if (
            processed.width < cfg.min_image_dimension
            or processed.height < cfg.min_image_dimension
        ):
            raise AppError(
                status_code=422,
                code=ErrorCode.INVALID_IMAGE,
                message=(
                    f"Kích thước ảnh sau khi xoay EXIF ({processed.width}x{processed.height}) "
                    f"nhỏ hơn ngưỡng tối thiểu {cfg.min_image_dimension}x{cfg.min_image_dimension}px."
                ),
                details={
                    "reason": "image_dimensions_too_small",
                    "width": processed.width,
                    "height": processed.height,
                },
            )

        candidates = _build_kb_candidates(repo)
        semaphore = _get_inference_semaphore(cfg.max_concurrent_inferences)
        async with semaphore:
            try:
                fb_result = await asyncio.wait_for(
                    asyncio.to_thread(
                        clip_service.suggest,
                        processed,
                        candidates=candidates,
                        requested_by_backend=True,
                        top_k=max(1, min(20, int(top_k))),
                        min_similarity=float(min_similarity),
                    ),
                    timeout=cfg.inference_timeout_seconds,
                )
            except TimeoutError as exc:
                raise AppError(
                    status_code=504,
                    code=ErrorCode.INFERENCE_TIMEOUT,
                    message="Quá thời gian chờ suy luận từ dịch vụ CLIP/VLM.",
                    details={"timeout_seconds": cfg.inference_timeout_seconds},
                ) from exc
        return fb_result.to_dict()
    finally:
        del processed
        del raw_bytes
        await file.close()
