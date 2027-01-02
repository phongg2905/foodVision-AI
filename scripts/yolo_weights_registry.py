"""Weights SHA-256 computation, registry manifest builder, and seed synchronizer.

Provides streaming C-speed SHA-256 hashing (`hashlib.file_digest`), artifact manifest
generation (`backend/configs/yolo_model_artifact.json`), GPU checkpoint import
validation, and automatic synchronization of `SHA-256` digests into `supabase/seed.sql`
and `backend/app/core/seed_fixtures.py` for Card #20 (`c5rVF4w5`).
"""

from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import shutil
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATASET_MANIFEST = REPO_ROOT / "backend" / "configs" / "dataset_ready_manifest.json"
DEFAULT_DATASET_48_MANIFEST = REPO_ROOT / "backend" / "configs" / "dataset_48_manifest.json"
DEFAULT_DATASET_48_QUALITY_REPORT = REPO_ROOT / "backend" / "configs" / "dataset_48_quality_report.json"
DEFAULT_WEIGHTS_PATH = REPO_ROOT / "backend" / "weights" / "yolo" / "ingredients_best.pt"
LEGACY_WEIGHTS_PATH = REPO_ROOT / "backend" / "weights" / "ingredients_best.pt"
DEFAULT_ARTIFACT_MANIFEST = REPO_ROOT / "backend" / "configs" / "yolo_model_artifact.json"
SEED_FIXTURES_PATH = REPO_ROOT / "backend" / "app" / "core" / "seed_fixtures.py"
SEED_SQL_PATH = REPO_ROOT / "supabase" / "seed.sql"

MODEL_ID_V1_20 = "55555555-5555-4555-8555-555555555501"
MODEL_ID_V2_48 = "55555555-5555-4555-8555-555555555502"
MODEL_ID_V3_48 = "55555555-5555-4555-8555-555555555503"

CANONICAL_20_CLASSES: dict[int, dict[str, str]] = {
    0: {"class_name": "tomato", "slug": "ca-chua", "name_vi": "Cà chua", "ingredient_id": "11111111-1111-4111-8111-111111111101", "category": "vegetable"},
    1: {"class_name": "egg", "slug": "trung-ga", "name_vi": "Trứng gà", "ingredient_id": "11111111-1111-4111-8111-111111111102", "category": "protein"},
    2: {"class_name": "potato", "slug": "khoai-tay", "name_vi": "Khoai tây", "ingredient_id": "11111111-1111-4111-8111-111111111202", "category": "vegetable"},
    3: {"class_name": "carrot", "slug": "ca-rot", "name_vi": "Cà rốt", "ingredient_id": "11111111-1111-4111-8111-111111111203", "category": "vegetable"},
    4: {"class_name": "onion", "slug": "hanh-tay", "name_vi": "Hành tây", "ingredient_id": "11111111-1111-4111-8111-111111111204", "category": "vegetable"},
    5: {"class_name": "garlic", "slug": "toi", "name_vi": "Tỏi", "ingredient_id": "11111111-1111-4111-8111-111111111205", "category": "spice"},
    6: {"class_name": "chili_pepper", "slug": "ot", "name_vi": "Ớt", "ingredient_id": "11111111-1111-4111-8111-111111111206", "category": "spice"},
    7: {"class_name": "cucumber", "slug": "dua-leo", "name_vi": "Dưa leo", "ingredient_id": "11111111-1111-4111-8111-111111111207", "category": "vegetable"},
    8: {"class_name": "cabbage", "slug": "bap-cai", "name_vi": "Bắp cải", "ingredient_id": "11111111-1111-4111-8111-111111111208", "category": "vegetable"},
    9: {"class_name": "broccoli", "slug": "bong-cai-xanh", "name_vi": "Bông cải xanh", "ingredient_id": "11111111-1111-4111-8111-111111111209", "category": "vegetable"},
    10: {"class_name": "mushroom", "slug": "nam", "name_vi": "Nấm", "ingredient_id": "11111111-1111-4111-8111-111111111210", "category": "vegetable"},
    11: {"class_name": "tofu", "slug": "dau-hu", "name_vi": "Đậu hũ", "ingredient_id": "11111111-1111-4111-8111-111111111103", "category": "protein"},
    12: {"class_name": "raw_chicken", "slug": "thit-ga-song", "name_vi": "Thịt gà sống", "ingredient_id": "11111111-1111-4111-8111-111111111212", "category": "protein"},
    13: {"class_name": "raw_pork", "slug": "thit-heo-song", "name_vi": "Thịt heo sống", "ingredient_id": "11111111-1111-4111-8111-111111111213", "category": "protein"},
    14: {"class_name": "raw_shrimp", "slug": "tom", "name_vi": "Tôm tươi", "ingredient_id": "11111111-1111-4111-8111-111111111214", "category": "seafood"},
    15: {"class_name": "whole_fish", "slug": "ca-nguyen-con", "name_vi": "Cá nguyên con", "ingredient_id": "11111111-1111-4111-8111-111111111215", "category": "seafood"},
    16: {"class_name": "ginger", "slug": "gung", "name_vi": "Gừng", "ingredient_id": "11111111-1111-4111-8111-111111111216", "category": "spice"},
    17: {"class_name": "scallion", "slug": "hanh-la", "name_vi": "Hành lá", "ingredient_id": "11111111-1111-4111-8111-111111111105", "category": "spice"},
    18: {"class_name": "bell_pepper", "slug": "ot-chuong", "name_vi": "Ớt chuông", "ingredient_id": "11111111-1111-4111-8111-111111111218", "category": "vegetable"},
    19: {"class_name": "sweet_corn", "slug": "bap-ngot", "name_vi": "Bắp ngọt", "ingredient_id": "11111111-1111-4111-8111-111111111219", "category": "vegetable"},
}

CANONICAL_48_CLASSES: dict[int, dict[str, str]] = {
    **CANONICAL_20_CLASSES,
    20: {"class_name": "banh_mi_burger", "slug": "banh-mi-burger", "name_vi": "Vỏ bánh Burger", "ingredient_id": "11111111-1111-4111-8111-111111111305", "category": "other"},
    21: {"class_name": "bi_dao", "slug": "bi-dao", "name_vi": "Bí đao", "ingredient_id": "11111111-1111-4111-8111-111111111323", "category": "vegetable"},
    22: {"class_name": "bi_do", "slug": "bi-do", "name_vi": "Bí đỏ", "ingredient_id": "11111111-1111-4111-8111-111111111314", "category": "vegetable"},
    23: {"class_name": "bo_lat", "slug": "bo-lat", "name_vi": "Bơ lạt", "ingredient_id": "11111111-1111-4111-8111-111111111303", "category": "other"},
    24: {"class_name": "bun_tuoi", "slug": "bun-tuoi", "name_vi": "Bún tươi", "ingredient_id": "11111111-1111-4111-8111-111111111319", "category": "other"},
    25: {"class_name": "ca_tim", "slug": "ca-tim", "name_vi": "Cà tím", "ingredient_id": "11111111-1111-4111-8111-111111111324", "category": "vegetable"},
    26: {"class_name": "cai_thia", "slug": "cai-thia", "name_vi": "Cải thìa", "ingredient_id": "11111111-1111-4111-8111-111111111313", "category": "vegetable"},
    27: {"class_name": "chanh", "slug": "chanh", "name_vi": "Chanh tươi", "ingredient_id": "11111111-1111-4111-8111-111111111311", "category": "vegetable"},
    28: {"class_name": "cua_dong", "slug": "cua-dong", "name_vi": "Cua đồng", "ingredient_id": "11111111-1111-4111-8111-111111111316", "category": "seafood"},
    29: {"class_name": "dau_phong", "slug": "dau-phong", "name_vi": "Đậu phộng", "ingredient_id": "11111111-1111-4111-8111-111111111327", "category": "protein"},
    30: {"class_name": "dau_que", "slug": "dau-que", "name_vi": "Đậu que", "ingredient_id": "11111111-1111-4111-8111-111111111322", "category": "vegetable"},
    31: {"class_name": "gia_do", "slug": "gia-do", "name_vi": "Giá đỗ", "ingredient_id": "11111111-1111-4111-8111-111111111325", "category": "vegetable"},
    32: {"class_name": "hanh_tim", "slug": "hanh-tim", "name_vi": "Hành tím", "ingredient_id": "11111111-1111-4111-8111-111111111310", "category": "spice"},
    33: {"class_name": "la_chanh", "slug": "la-chanh", "name_vi": "Lá chanh", "ingredient_id": "11111111-1111-4111-8111-111111111309", "category": "spice"},
    34: {"class_name": "me_chua", "slug": "me-chua", "name_vi": "Me chua", "ingredient_id": "11111111-1111-4111-8111-111111111320", "category": "spice"},
    35: {"class_name": "mi_y", "slug": "mi-y", "name_vi": "Mì Ý", "ingredient_id": "11111111-1111-4111-8111-111111111302", "category": "other"},
    36: {"class_name": "mong_toi", "slug": "mong-toi", "name_vi": "Rau mồng tơi", "ingredient_id": "11111111-1111-4111-8111-111111111318", "category": "vegetable"},
    37: {"class_name": "muc_tuoi", "slug": "muc-tuoi", "name_vi": "Mực tươi", "ingredient_id": "11111111-1111-4111-8111-111111111315", "category": "seafood"},
    38: {"class_name": "muop_huong", "slug": "muop-huong", "name_vi": "Mướp hương", "ingredient_id": "11111111-1111-4111-8111-111111111326", "category": "vegetable"},
    39: {"class_name": "nghe", "slug": "nghe", "name_vi": "Nghệ tươi", "ingredient_id": "11111111-1111-4111-8111-111111111308", "category": "spice"},
    40: {"class_name": "pho_mai_cheddar", "slug": "pho-mai-cheddar", "name_vi": "Phô mai Cheddar", "ingredient_id": "11111111-1111-4111-8111-111111111304", "category": "other"},
    41: {"class_name": "rau_day", "slug": "rau-day", "name_vi": "Rau đay", "ingredient_id": "11111111-1111-4111-8111-111111111317", "category": "vegetable"},
    42: {"class_name": "rau_muong", "slug": "rau-muong", "name_vi": "Rau muống", "ingredient_id": "11111111-1111-4111-8111-111111111312", "category": "vegetable"},
    43: {"class_name": "sa", "slug": "sa", "name_vi": "Sả", "ingredient_id": "11111111-1111-4111-8111-111111111307", "category": "spice"},
    44: {"class_name": "suon_heo", "slug": "suon-heo", "name_vi": "Sườn heo", "ingredient_id": "11111111-1111-4111-8111-111111111321", "category": "protein"},
    45: {"class_name": "thit_ba_chi", "slug": "thit-ba-chi", "name_vi": "Thịt ba chỉ", "ingredient_id": "11111111-1111-4111-8111-111111111104", "category": "protein"},
    46: {"class_name": "thit_bo", "slug": "thit-bo", "name_vi": "Thịt bò", "ingredient_id": "11111111-1111-4111-8111-111111111301", "category": "protein"},
    47: {"class_name": "xa_lach", "slug": "xa-lach", "name_vi": "Rau xà lách", "ingredient_id": "11111111-1111-4111-8111-111111111306", "category": "vegetable"},
}


def detect_checkpoint_class_count(weights_path: Path) -> int:
    """Inspect `.pt` checkpoint to determine whether it is a 48-class or 20-class model."""
    try:
        from ultralytics import YOLO

        y = YOLO(str(weights_path))
        names = getattr(y, "names", None)
        if isinstance(names, (dict, list)) and len(names) in (20, 48):
            return len(names)
    except Exception:
        pass
    return 48 if "48" in weights_path.name else 20


_SEED_FIXTURE_SHA_48_RE = re.compile(r'(MODEL_YOLO_48_V2_SHA256\s*=\s*")[0-9a-f]{64}(")')
_SEED_FIXTURE_SHA_20_RE = re.compile(r'(MODEL_YOLO_V1_20_SHA256\s*=\s*")[0-9a-f]{64}(")')
_SEED_SQL_SHA_COMMENT_RE = re.compile(r"(--\s*SHA-256\s*\(64 hex\):\s*)[0-9a-f]{64}")
_SEED_SQL_ACTIVE_MODEL_SHA_RE = re.compile(
    r"('55555555-5555-4555-8555-555555555502'.*?'weights/yolo/ingredients_best\.pt',\s*')[0-9a-f]{64}(')",
    re.DOTALL,
)


# THUẬT TOÁN: Tính mã băm mật mã SHA-256 theo luồng C-level (hashlib.file_digest)
# giúp đọc tệp trọng số .pt lớn với bộ nhớ đệm O(1) mà không nạp toàn bộ byte vào RAM Python.
def compute_file_sha256(file_path: Path) -> tuple[str, int]:
    size_bytes = file_path.stat().st_size
    with open(file_path, "rb") as fh:
        digest = hashlib.file_digest(fh, "sha256").hexdigest()
    return digest, size_bytes


# THUẬT TOÁN: Đồng bộ nguyên tử mã băm SHA-256 (64 ký tự hex) của tệp trọng số mới
# vào cả seed_fixtures.py (Backend InMemory) và supabase/seed.sql (Database Seed)
# mà không ghi đè bản ghi model lịch sử `...5501` (`ADR-006`).
def sync_weights_sha256_across_repo(weights_sha256: str, *, num_classes: int = 48) -> None:
    if len(weights_sha256) != 64:
        raise ValueError(f"Expected 64-char hex SHA-256, got: {weights_sha256}")

    if SEED_FIXTURES_PATH.exists():
        old_py = SEED_FIXTURES_PATH.read_text(encoding="utf-8")
        pattern = _SEED_FIXTURE_SHA_48_RE if num_classes == 48 else _SEED_FIXTURE_SHA_20_RE
        new_py = pattern.sub(rf"\g<1>{weights_sha256}\g<2>", old_py)
        if new_py != old_py:
            SEED_FIXTURES_PATH.write_text(new_py, encoding="utf-8")

    if SEED_SQL_PATH.exists():
        old_sql = SEED_SQL_PATH.read_text(encoding="utf-8")
        new_sql = _SEED_SQL_SHA_COMMENT_RE.sub(rf"\g<1>{weights_sha256}", old_sql)
        if num_classes == 48:
            new_sql = _SEED_SQL_ACTIVE_MODEL_SHA_RE.sub(
                rf"\g<1>{weights_sha256}\g<2>", new_sql
            )
        if new_sql != old_sql:
            SEED_SQL_PATH.write_text(new_sql, encoding="utf-8")


def read_dataset_manifest_meta(num_classes: int = 20) -> tuple[str, int]:
    """Read real canonical `manifest_sha256` & `locked_eval_class_count` for 20-class or 48-class datasets."""
    if num_classes == 48:
        if DEFAULT_DATASET_48_MANIFEST.exists():
            ds48_meta = json.loads(DEFAULT_DATASET_48_MANIFEST.read_text(encoding="utf-8"))
            sha48 = str(ds48_meta.get("manifest_sha256", ""))
            locked48 = int(
                ds48_meta.get(
                    "locked_eval_class_count",
                    ds48_meta.get("locked_class_count", 48),
                )
            )
            return sha48, locked48
        if DEFAULT_DATASET_48_QUALITY_REPORT.exists():
            digest, _ = compute_file_sha256(DEFAULT_DATASET_48_QUALITY_REPORT)
            return digest, 48
        return "", 48

    if not DEFAULT_DATASET_MANIFEST.exists():
        return "", 20
    ds_meta = json.loads(DEFAULT_DATASET_MANIFEST.read_text(encoding="utf-8"))
    sha = str(ds_meta.get("manifest_sha256", ""))
    locked_eval = int(ds_meta.get("locked_eval_class_count", ds_meta.get("locked_class_count", 20)))
    return sha, locked_eval


# THUẬT TOÁN: Xuất tệp đặc tả quản trị mô hình yolo_model_artifact.json chứa đầy đủ
# siêu dữ liệu huấn luyện, khóa lớp NFR-11, ánh xạ 20 nhãn chuẩn và mã băm SHA-256.
# Mặc định chỉ lưu một bản trọng số chuẩn duy nhất tại `weights_path` (tránh nhân bản 19 MB).
# Độ phức tạp: Time O(S_file) băm luồng SHA-256, Space O(1).
def write_yolo_artifact_manifest(
    *,
    weights_path: Path,
    artifact_manifest_path: Path,
    hyperparameters: dict[str, Any],
    training_metrics: dict[str, Any],
    training_backend: str,
    sync_repo_seeds: bool = True,
    mirror_legacy_path: bool = False,
    num_classes: int | None = None,
) -> dict[str, Any]:
    if mirror_legacy_path and weights_path.resolve() != LEGACY_WEIGHTS_PATH.resolve():
        LEGACY_WEIGHTS_PATH.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(weights_path, LEGACY_WEIGHTS_PATH)

    resolved_nc = num_classes if num_classes in (20, 48) else detect_checkpoint_class_count(weights_path)
    active_classes = CANONICAL_48_CLASSES if resolved_nc == 48 else CANONICAL_20_CLASSES

    weights_sha256, weights_size_bytes = compute_file_sha256(weights_path)
    dataset_sha256, locked_eval_k = read_dataset_manifest_meta(resolved_nc)
    family_str = str(hyperparameters.get("model_family", "yolo11m"))
    if resolved_nc == 48:
        model_id_str = MODEL_ID_V3_48 if family_str == "yolo11l" else MODEL_ID_V2_48
        version_str = (
            "yolo11l-foodvision-48-v3.0"
            if family_str == "yolo11l"
            else f"{family_str}-foodvision-48-v2.0"
        )
        ds_ver = (
            "foodvision-yolo-48-v3.0.0"
            if family_str == "yolo11l"
            else "foodvision-yolo-48-v2.0.0"
        )
        eval_k = locked_eval_k
    elif family_str == "yolo11m":
        model_id_str = MODEL_ID_V1_20
        version_str = "yolo11m-foodvision-v1.2"
        ds_ver = "food-ingredients-v1.0"
        eval_k = locked_eval_k
    elif family_str == "yolo11s":
        model_id_str = MODEL_ID_V1_20
        version_str = "yolo11s-foodvision-v1.1"
        ds_ver = "food-ingredients-v1.0"
        eval_k = locked_eval_k
    else:
        model_id_str = MODEL_ID_V1_20
        version_str = "yolo11n-foodvision-v1.0"
        ds_ver = "food-ingredients-v1.0"
        eval_k = locked_eval_k

    existing_calibration: dict[str, Any] | None = None
    if artifact_manifest_path.exists():
        try:
            prev = json.loads(artifact_manifest_path.read_text(encoding="utf-8"))
            if (
                isinstance(prev.get("calibration"), dict)
                and int(prev.get("class_count", 20)) == resolved_nc
            ):
                existing_calibration = prev["calibration"]
        except (OSError, ValueError):
            existing_calibration = None

    artifact_manifest: dict[str, Any] = {
        "model_id": model_id_str,
        "version": version_str,
        "family": family_str,
        "training_backend": training_backend,
        "dataset_version": ds_ver,
        "dataset_manifest_sha256": dataset_sha256,
        "locked_eval_class_count": eval_k,
        "artifact_ref": "weights/yolo/ingredients_best.pt",
        "weights_sha256": weights_sha256,
        "weights_size_bytes": weights_size_bytes,
        "class_count": resolved_nc,
        "confidence_threshold": 0.25,
        "review_threshold": 0.80,
        "status": "active",
        "hyperparameters": hyperparameters,
        "pilot_metrics": training_metrics,
        "labels": [
            {
                "class_index": idx,
                "class_name": info["class_name"],
                "slug": info["slug"],
                "name_vi": info["name_vi"],
                "ingredient_id": info["ingredient_id"],
                "category": info["category"],
            }
            for idx, info in sorted(active_classes.items())
        ],
        "exported_at": datetime.now(timezone.utc).isoformat(),
    }
    if existing_calibration is not None:
        artifact_manifest["calibration"] = existing_calibration

    artifact_manifest_path.parent.mkdir(parents=True, exist_ok=True)
    artifact_manifest_path.write_text(
        json.dumps(artifact_manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    if sync_repo_seeds and weights_path.resolve() == DEFAULT_WEIGHTS_PATH.resolve():
        sync_weights_sha256_across_repo(weights_sha256, num_classes=resolved_nc)

    return artifact_manifest


# THUẬT TOÁN: Nhập khẩu và xác thực tệp trọng số Ultralytics YOLO (.pt) huấn luyện từ GPU
# (Google Colab / Kaggle T4), sao chép về kho trọng số chuẩn và tự động đồng bộ mã băm SHA-256.
def import_external_yolo_weights(
    source_pt_path: Path,
    *,
    weights_path: Path = DEFAULT_WEIGHTS_PATH,
    artifact_manifest_path: Path = DEFAULT_ARTIFACT_MANIFEST,
    hyperparameters: dict[str, Any] | None = None,
    sync_repo_seeds: bool = True,
) -> dict[str, Any]:
    if not source_pt_path.exists() or source_pt_path.stat().st_size <= 0:
        raise FileNotFoundError(f"Valid .pt weights file not found: {source_pt_path}")

    weights_path.parent.mkdir(parents=True, exist_ok=True)
    if source_pt_path.resolve() != weights_path.resolve():
        shutil.copyfile(source_pt_path, weights_path)

    name_l = source_pt_path.name.lower()
    size_b = source_pt_path.stat().st_size
    if "11l" in name_l or "_l640" in name_l or "_l768" in name_l or size_b > 46_000_000:
        inferred_family = "yolo11l"
    elif "11m" in name_l or "_m640" in name_l or "_m800" in name_l or size_b > 30_000_000:
        inferred_family = "yolo11m"
    elif "11s" in name_l or "_s640" in name_l or "_s800" in name_l or size_b > 12_000_000:
        inferred_family = "yolo11s"
    else:
        inferred_family = "yolo11n"
    is_upgraded = inferred_family in ("yolo11s", "yolo11m", "yolo11l")
    hparams = hyperparameters or {
        "model_family": inferred_family,
        "imgsz": 768 if inferred_family == "yolo11l" else 640,
        "epochs": 80 if inferred_family == "yolo11l" else (55 if is_upgraded else 100),
        "patience": 18 if inferred_family == "yolo11l" else (15 if is_upgraded else 20),
        "mosaic": 0.7,
        "close_mosaic": 10 if inferred_family in ("yolo11m", "yolo11l") else 0,
        "mixup": 0.12 if inferred_family == "yolo11l" else (0.05 if is_upgraded else 0.1),
        "copy_paste": 0.25 if inferred_family == "yolo11l" else (0.20 if inferred_family == "yolo11m" else (0.15 if inferred_family == "yolo11s" else 0.0)),
        "cos_lr": is_upgraded,
        "hard_negative_train_ratio": 0.18 if inferred_family in ("yolo11m", "yolo11l") else 0.122,
        "confidence_threshold": 0.25,
        "review_threshold": 0.80,
        "nms_iou_threshold": 0.50,
    }
    return write_yolo_artifact_manifest(
        weights_path=weights_path,
        artifact_manifest_path=artifact_manifest_path,
        hyperparameters=hparams,
        training_metrics={"imported_from": source_pt_path.name},
        training_backend="ultralytics_gpu_imported",
        sync_repo_seeds=sync_repo_seeds,
    )
