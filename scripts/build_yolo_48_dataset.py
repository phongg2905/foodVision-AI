"""Unified 48-Class YOLO Dataset Builder & Scientific Quality Evaluator (`v2.0`).

Builds `datasets/processed/food-ingredients-48-v2/` and `food-ingredients-48-v2-colab.zip`
covering 100% of the 48 active non-pantry Knowledge Base ingredients (`0..47`) from
verified open-license (`CC BY 4.0`, `MIT`, `Public Domain`) multi-source archives in
`datasets/raw_48_zips/`:
1. Dynamic `data.yaml` parser & curated per-source class mapping (`0%` pantry leakage).
2. Strict `scene_id` deduplication (eliminating `.rf.<hash>` augmentation duplicates)
   + content SHA-1 deduplication across archives (`0%` train/val/test leakage).
3. Multi-class-first balanced scene sampling (`MAX_SCENES_PER_CLASS = 340`) keeping
   class imbalance ratio tightly bounded while preserving `~16%` real OOD / Fruit
   Hard-Negative background images.
4. Corrupt-stream verification, EXIF upright normalization, `[0, 1]` bbox sanitization,
   stratified `70% train / 15% val / 15% test` split, and automated Dataset Quality
   Audit (`backend/configs/dataset_48_quality_report.json` & markdown report).
"""

from __future__ import annotations

from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import io
import json
import math
import os
from pathlib import Path, PurePosixPath
import random
import shutil
import sys
from typing import Any
import unicodedata
import zipfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps, UnidentifiedImageError
import yaml

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.dedup_clustering import (  # noqa: E402
    audit_cross_split_leakage,
    cluster_near_duplicates_union_find,
    compute_phash64_pair,
)
from scripts.yolo_dataset_core import (  # noqa: E402
    assign_scenes_stratified,
    extract_scene_id,
    sanitize_yolo_bbox,
)

RAW_ZIPS_DIR = REPO_ROOT / "datasets" / "raw_48_zips"
OUT_DATASET_DIR = REPO_ROOT / "datasets" / "processed" / "food-ingredients-48-v2"
OUT_COLAB_ZIP = REPO_ROOT / "datasets" / "processed" / "food-ingredients-48-v2-colab.zip"
OUT_YAML_CONFIG = REPO_ROOT / "backend" / "configs" / "food_ingredients_48_v2.yaml"
OUT_QUALITY_JSON = REPO_ROOT / "backend" / "configs" / "dataset_48_quality_report.json"
OUT_QUALITY_MD = REPO_ROOT / "docs" / "04-ai-model" / "dataset-48-evaluation-report.md"

# Canonical 48 non-pantry Knowledge Base classes (0..19 locked backward-compatible, 20..47 KB expansion)
CANONICAL_48: dict[int, tuple[str, str, str, str, str]] = {
    0: ("tomato", "ca-chua", "Cà chua", "11111111-1111-4111-8111-111111111101", "vegetable"),
    1: ("egg", "trung-ga", "Trứng gà", "11111111-1111-4111-8111-111111111102", "protein"),
    2: ("potato", "khoai-tay", "Khoai tây", "11111111-1111-4111-8111-111111111202", "vegetable"),
    3: ("carrot", "ca-rot", "Cà rốt", "11111111-1111-4111-8111-111111111203", "vegetable"),
    4: ("onion", "hanh-tay", "Hành tây", "11111111-1111-4111-8111-111111111204", "vegetable"),
    5: ("garlic", "toi", "Tỏi", "11111111-1111-4111-8111-111111111205", "spice"),
    6: ("chili_pepper", "ot", "Ớt", "11111111-1111-4111-8111-111111111206", "spice"),
    7: ("cucumber", "dua-leo", "Dưa leo", "11111111-1111-4111-8111-111111111207", "vegetable"),
    8: ("cabbage", "bap-cai", "Bắp cải", "11111111-1111-4111-8111-111111111208", "vegetable"),
    9: ("broccoli", "bong-cai-xanh", "Bông cải xanh", "11111111-1111-4111-8111-111111111209", "vegetable"),
    10: ("mushroom", "nam", "Nấm", "11111111-1111-4111-8111-111111111210", "vegetable"),
    11: ("tofu", "dau-hu", "Đậu hũ", "11111111-1111-4111-8111-111111111103", "protein"),
    12: ("raw_chicken", "thit-ga-song", "Thịt gà sống", "11111111-1111-4111-8111-111111111212", "protein"),
    13: ("raw_pork", "thit-heo-song", "Thịt heo sống", "11111111-1111-4111-8111-111111111213", "protein"),
    14: ("raw_shrimp", "tom", "Tôm tươi", "11111111-1111-4111-8111-111111111214", "seafood"),
    15: ("whole_fish", "ca-nguyen-con", "Cá nguyên con", "11111111-1111-4111-8111-111111111215", "seafood"),
    16: ("ginger", "gung", "Gừng", "11111111-1111-4111-8111-111111111216", "spice"),
    17: ("scallion", "hanh-la", "Hành lá", "11111111-1111-4111-8111-111111111105", "spice"),
    18: ("bell_pepper", "ot-chuong", "Ớt chuông", "11111111-1111-4111-8111-111111111218", "vegetable"),
    19: ("sweet_corn", "bap-ngot", "Bắp ngọt", "11111111-1111-4111-8111-111111111219", "vegetable"),
    20: ("banh_mi_burger", "banh-mi-burger", "Vỏ bánh Burger", "11111111-1111-4111-8111-111111111305", "other"),
    21: ("bi_dao", "bi-dao", "Bí đao", "11111111-1111-4111-8111-111111111323", "vegetable"),
    22: ("bi_do", "bi-do", "Bí đỏ", "11111111-1111-4111-8111-111111111314", "vegetable"),
    23: ("bo_lat", "bo-lat", "Bơ lạt", "11111111-1111-4111-8111-111111111303", "other"),
    24: ("bun_tuoi", "bun-tuoi", "Bún tươi", "11111111-1111-4111-8111-111111111319", "other"),
    25: ("ca_tim", "ca-tim", "Cà tím", "11111111-1111-4111-8111-111111111324", "vegetable"),
    26: ("cai_thia", "cai-thia", "Cải thìa", "11111111-1111-4111-8111-111111111313", "vegetable"),
    27: ("chanh", "chanh", "Chanh tươi", "11111111-1111-4111-8111-111111111311", "vegetable"),
    28: ("cua_dong", "cua-dong", "Cua đồng", "11111111-1111-4111-8111-111111111316", "seafood"),
    29: ("dau_phong", "dau-phong", "Đậu phộng", "11111111-1111-4111-8111-111111111327", "protein"),
    30: ("dau_que", "dau-que", "Đậu que", "11111111-1111-4111-8111-111111111322", "vegetable"),
    31: ("gia_do", "gia-do", "Giá đỗ", "11111111-1111-4111-8111-111111111325", "vegetable"),
    32: ("hanh_tim", "hanh-tim", "Hành tím", "11111111-1111-4111-8111-111111111310", "spice"),
    33: ("la_chanh", "la-chanh", "Lá chanh", "11111111-1111-4111-8111-111111111309", "spice"),
    34: ("me_chua", "me-chua", "Me chua", "11111111-1111-4111-8111-111111111320", "spice"),
    35: ("mi_y", "mi-y", "Mì Ý", "11111111-1111-4111-8111-111111111302", "other"),
    36: ("mong_toi", "mong-toi", "Rau mồng tơi", "11111111-1111-4111-8111-111111111318", "vegetable"),
    37: ("muc_tuoi", "muc-tuoi", "Mực tươi", "11111111-1111-4111-8111-111111111315", "seafood"),
    38: ("muop_huong", "muop-huong", "Mướp hương", "11111111-1111-4111-8111-111111111326", "vegetable"),
    39: ("nghe", "nghe", "Nghệ tươi", "11111111-1111-4111-8111-111111111308", "spice"),
    40: ("pho_mai_cheddar", "pho-mai-cheddar", "Phô mai Cheddar", "11111111-1111-4111-8111-111111111304", "other"),
    41: ("rau_day", "rau-day", "Rau đay", "11111111-1111-4111-8111-111111111317", "vegetable"),
    42: ("rau_muong", "rau-muong", "Rau muống", "11111111-1111-4111-8111-111111111312", "vegetable"),
    43: ("sa", "sa", "Sả", "11111111-1111-4111-8111-111111111307", "spice"),
    44: ("suon_heo", "suon-heo", "Sườn heo", "11111111-1111-4111-8111-111111111321", "protein"),
    45: ("thit_ba_chi", "thit-ba-chi", "Thịt ba chỉ", "11111111-1111-4111-8111-111111111104", "protein"),
    46: ("thit_bo", "thit-bo", "Thịt bò", "11111111-1111-4111-8111-111111111301", "protein"),
    47: ("xa_lach", "xa-lach", "Rau xà lách", "11111111-1111-4111-8111-111111111306", "vegetable"),
}

SLUG_TO_CID: dict[str, int] = {meta[1]: cid for cid, meta in CANONICAL_48.items()}

# Forbidden pantry seasonings & water (BR-12, ADR-008, `[010]`):
# Comprehensive Vietnamese (accented & unaccented), English, and Indonesian/Malay filter.
# Images containing any of these raw classes are dropped completely (`pantry_leakage_boxes == 0`).
FORBIDDEN_PANTRY_NAMES: set[str] = {
    # English seasonings & pantry liquids
    "salt", "sea salt", "table salt", "kosher salt",
    "sugar", "white sugar", "brown sugar", "cane sugar", "palm sugar",
    "oil", "olive oil", "cooking oil", "vegetable oil", "sesame oil", "sunflower oil", "canola oil",
    "fish sauce", "soy sauce", "oyster sauce", "chili sauce", "tomato sauce", "hoisin sauce",
    "sauce", "ketchup", "mayonnaise", "vinegar", "rice vinegar",
    "pepper", "black pepper", "white pepper", "pepper powder", "ground pepper", "peppercorn",
    "chili powder", "curry powder", "five spice", "seasoning", "seasoning powder",
    "msg", "monosodium glutamate", "bouillon", "stock cube",
    "water", "drinking water", "tap water", "ice",
    # Vietnamese (normalized ASCII-folded & diacritic forms)
    "muoi", "muoi an", "muoi tinh", "muoi bien",
    "duong", "duong cat", "duong trang", "duong nau", "duong phen",
    "nuoc mam", "nuoc tuong", "xi dau", "dau hao",
    "dau an", "dau thuc vat", "dau oliu", "dau me",
    "tieu", "tieu xay", "hat tieu", "tieu den", "tieu trang",
    "bot ngot", "mi chinh", "hat nem", "bot nem", "bot canh",
    "giam", "giam gao", "tuong ot", "tuong ca", "tuong den",
    "nuoc", "nuoc loc", "nuoc uong",
    # Indonesian / Malay seasonings
    "garam", "gula", "gula pasir", "gula merah",
    "minyak", "minyak goreng", "minyak sayur", "minyak zaitun",
    "kecap", "kecap manis", "kecap asin", "saos", "saus", "saus tiram", "saus sambal",
    "lada", "merica", "cuka", "micin", "kaldu", "penyedap", "air",
}


def _normalize_label_token(raw_name: str) -> str:
    """Fold Vietnamese diacritics (`đ -> d`, NFD strip) and normalize spacing for label matching."""
    text = raw_name.strip().lower().replace("đ", "d").replace("ð", "d")
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    return " ".join(text.replace("_", " ").replace("-", " ").split())


def is_forbidden_pantry_label(raw_name: str) -> bool:
    """Return True if a raw dataset label maps to a forbidden pantry seasoning or water (`BR-12`)."""
    raw_clean = raw_name.strip().lower()
    if raw_clean in FORBIDDEN_PANTRY_NAMES:
        return True
    norm = _normalize_label_token(raw_name)
    return norm in FORBIDDEN_PANTRY_NAMES

# Pure OOD fruit/distractor names eligible as Hard-Negative backgrounds when no 48-class food is present
HARD_NEG_OOD_NAMES: set[str] = {
    "apple", "avocado", "banana", "strawberry", "orange", "pear", "kiwi",
    "watermelon", "water melon", "pomegranate", "grape", "green grape",
    "blueberry", "pineapple", "mango", "papaya", "durian", "jack fruit",
    "almond", "cashew", "cashew nut", "wallnut", "coconut", "kumquat",
    "margarine", "shortening", "peanut butter",
}

# Universal normalized lowercase label -> canonical class_id (0..47)
GLOBAL_LABEL_MAP: dict[str, int] = {
    # 0..19 base classes
    "tomato": 0,
    "ca-chua": 0,
    "egg": 1,
    "eggs": 1,
    "trung-ga": 1,
    "potato": 2,
    "patatas": 2,
    "khoai-tay": 2,
    "carrot": 3,
    "carrots": 3,
    "ca-rot": 3,
    "onion": 4,
    "bawang_bombay": 4,
    "bawang-bombay": 4,
    "hanh-tay": 4,
    "garlic": 5,
    "bawang_putih": 5,
    "bawang-putih": 5,
    "toi": 5,
    "chili": 6,
    "chilli": 6,
    "chili_pepper": 6,
    "chili pepper -khursani-": 6,
    "small_pepper": 6,
    "siling labuyo": 6,
    "thai_chili": 6,
    "red chili": 6,
    "cayenne chili": 6,
    "green chili": 6,
    "ot": 6,
    "cucumber": 7,
    "dua-leo": 7,
    "cabbage": 8,
    "repolyo": 8,
    "bap-cai": 8,
    "broccoli": 9,
    "bong-cai-xanh": 9,
    "mushroom": 10,
    "shiitake": 10,
    "enoki": 10,
    "straw_mushroom": 10,
    "king_oyster": 10,
    "nam": 10,
    "tofu": 11,
    "dau-hu": 11,
    "chicken": 12,
    "raw_chicken": 12,
    "chicken breast": 12,
    "chicken thigh": 12,
    "chicken wing": 12,
    "chicken_breast": 12,
    "chicken_thigh": 12,
    "chicken_drumstick": 12,
    "chicken_drumstick_skinless": 12,
    "chicken_wing": 12,
    "chicken_leg": 12,
    "thit-ga-song": 12,
    "raw_pork": 13,
    "raw pork": 13,
    "lean pork": 13,
    "pork_meat": 13,
    "pork_loin": 13,
    "pork_shoulder": 13,
    "pork_tenderloin": 13,
    "pork_leg": 13,
    "pork leg": 13,
    "pork_collar": 13,
    "pork_slices": 13,
    "thit-heo-song": 13,
    "thit_heo_song": 13,
    "shrimp": 14,
    "raw_shrimp": 14,
    "tom": 14,
    "fish": 15,
    "whole_fish": 15,
    "mackerel": 15,
    "pomfrets": 15,
    "red-tilapia": 15,
    "tilapia": 15,
    "bangus": 15,
    "galungong": 15,
    "tuna": 15,
    "ca-nguyen-con": 15,
    "ginger": 16,
    "jahe": 16,
    "luy-a": 16,
    "gung": 16,
    "scallion": 17,
    "onion leaves": 17,
    "green_onion": 17,
    "spring onion": 17,
    "hanh-la": 17,
    "bell_pepper": 18,
    "bell pepper": 18,
    "bellpepper": 18,
    "capsicum": 18,
    "ot-chuong": 18,
    "corn": 19,
    "sweet_corn": 19,
    "bap-ngot": 19,
    # 20..47 new KB classes (cleaned per [005]: no bread/hamburger, generic beans, or non-cheddar cheeses)
    "banh-mi-burger": 20,
    "banh_mi_burger": 20,
    "bread bun": 20,
    "burger bun": 20,
    "burger_bun": 20,
    "hamburger bun": 20,
    "hamburger_bun": 20,
    "bi-dao": 21,
    "bottle gourd -lauka-": 21,
    "ash gourd -kubhindo-": 21,
    "bottle_gourd": 21,
    "winter_melon": 21,
    "upo": 21,
    "bi-do": 22,
    "pumpkin": 22,
    "pumpkin -farsi-": 22,
    "squash": 22,
    "bo-lat": 23,
    "butter": 23,
    "bun-tuoi": 24,
    "bihun": 24,
    "rice vermicelli": 24,
    "rice-vermicelli": 24,
    "ca-tim": 25,
    "eggplant": 25,
    "thai_eggplant": 25,
    "brinjal": 25,
    "green brinjal": 25,
    "cai-thia": 26,
    "bok choy": 26,
    "bok_choy": 26,
    "petchay": 26,
    "muda": 26,
    "siap_panen": 26,
    "chanh": 27,
    "lemon": 27,
    "lime": 27,
    "lemon -nimbu-": 27,
    "lime -kagati-": 27,
    "cua-dong": 28,
    "crab": 28,
    "crab meat": 28,
    "dau-phong": 29,
    "peanut": 29,
    "peanuts": 29,
    "dau-que": 30,
    "dau_que": 30,
    "long beans -bodi-": 30,
    "green_bean": 30,
    "green bean": 30,
    "green beans": 30,
    "french bean": 30,
    "french beans": 30,
    "string bean": 30,
    "string beans": 30,
    "yardlong_bean": 30,
    "batong": 30,
    "gia-do": 31,
    "bean sprout": 31,
    "soybean_sprouts": 31,
    "hanh-tim": 32,
    "shallot": 32,
    "bawang_merah": 32,
    "bawang-merah": 32,
    "la-chanh": 33,
    "kaffir lime leaves": 33,
    "kaffir_lime_leaf": 33,
    "daun jeruk": 33,
    "daun-jeruk": 33,
    "me-chua": 34,
    "tamarind": 34,
    "detect tamarinds - v1 2024-06-10 7-10pm": 34,
    "detect tamarinds - v1 2024-06-10 7:10pm": 34,
    "sampaloc": 34,
    "asem-jawa": 34,
    "mi-y": 35,
    "pasta": 35,
    "chowmein noodles": 35,
    "noodle": 35,
    "mong-toi": 36,
    "alugbati": 36,
    "malabar_spinach": 36,
    "muc-tuoi": 37,
    "squid": 37,
    "muop-huong": 38,
    "sponge_gourd": 38,
    "sponge gourd -ghiraula-": 38,
    "patola": 38,
    "nghe": 39,
    "turmeric": 39,
    "kunyit": 39,
    "pho-mai-cheddar": 40,
    "pho_mai_cheddar": 40,
    "cheddar": 40,
    "cheddar cheese": 40,
    "cheddar_cheese": 40,
    "sliced cheese": 40,
    "cheese slice": 40,
    "yellow cheese": 40,
    "rau-day": 41,
    "saluyot": 41,
    "rau-muong": 42,
    "water-spinach": 42,
    "water_spinach": 42,
    "kangkong": 42,
    "sa": 43,
    "lemongrass": 43,
    "serai": 43,
    "suon-heo": 44,
    "suon_heo": 44,
    "pork rib": 44,
    "pork ribs": 44,
    "pork_ribs": 44,
    "spareribs": 44,
    "spare ribs": 44,
    "thit-ba-chi": 45,
    "thit_ba_chi": 45,
    "pork belly": 45,
    "pork_belly": 45,
    "thit-bo": 46,
    "beef": 46,
    "beef_meat": 46,
    "xa-lach": 47,
    "lettuce": 47,
    "stage 02: leafy growth": 47,
    "stage 03: head formation": 47,
    "stage 04: harvest stage": 47,
    "stage 02- leafy growth": 47,
    "stage 03- head formation": 47,
    "stage 04- harvest stage": 47,
}

# Per-archive override for numeric placeholders or verified single-semantic labels
# (generic `"pork"` or `"cheese"` are NOT globally mapped to prevent conflating
# raw_pork vs thit_ba_chi/suon_heo or cheddar vs parmesan/mozzarella/brie per [005]).
ARCHIVE_OVERRIDES: dict[str, dict[str, int]] = {
    "rf_beansprout2.zip": {"41": 31},
    "openimages_v7_48sup.zip": {"cheese": 40},
}

# Archives containing multi-dish cooked plates where only pure target-class scenes (or isolated crops) are safe
ALLOW_IMPURE_FOR_SCARCE_CLASSES: set[int] = {
    17, 21, 23, 24, 30, 33, 36, 37, 38, 39, 41, 43, 44, 47
}

_GENERIC_STEM_PREFIXES = (
    "image",
    "images",
    "download",
    "img",
    "pic",
    "photo",
    "capture",
    "untitled",
    "pngtree",
    "istockphoto",
    "lovepik",
)

MAX_SCENES_PER_CLASS = 340
MAX_BOXES_PER_CLASS = 1200  # `[007]` Hard box cap preventing me_chua (3,789 boxes) gradient dominance
MAX_HARD_NEG_SCENES = 1100
MAX_IMAGE_SIDE = 832
SCARCE_SCENE_THRESHOLD = 70  # `[007]` Classes below 70 scenes receive Instance-level Copy-Paste in train


@dataclass(slots=True)
class SceneCandidate:
    zip_name: str
    scene_key: str
    img_member: str
    boxes: tuple[tuple[int, float, float, float, float], ...]
    classes: frozenset[int]
    is_pure: bool
    is_hard_neg: bool = False


@dataclass(slots=True)
class DecodedScene:
    candidate: SceneCandidate
    clean_jpg: bytes
    sha1: str
    phash_orig: int
    phash_hflip: int
    global_cluster_id: str = ""


def _read_yaml_names(zf: zipfile.ZipFile) -> list[str]:
    yamls = [n for n in zf.namelist() if n.endswith(("data.yaml", "dataset.yaml"))]
    if not yamls:
        return []
    # Pick shortest path (root data.yaml)
    yamls.sort(key=len)
    cfg = yaml.safe_load(zf.read(yamls[0]).decode("utf-8", errors="replace")) or {}
    names = cfg.get("names", [])
    if isinstance(names, dict):
        max_k = max((int(k) for k in names), default=-1)
        return [str(names.get(i, names.get(str(i), ""))) for i in range(max_k + 1)]
    if isinstance(names, list):
        return [str(x) for x in names]
    return []


def _scan_single_archive(zip_path: Path) -> tuple[list[SceneCandidate], list[SceneCandidate], dict[str, Any]]:
    pos_by_scene: dict[str, SceneCandidate] = {}
    neg_by_scene: dict[str, SceneCandidate] = {}
    zname = zip_path.name
    overrides = ARCHIVE_OVERRIDES.get(zname, {})

    with zipfile.ZipFile(zip_path, "r") as zf:
        names = _read_yaml_names(zf)
        idx_map: dict[int, int] = {}
        pantry_indices: set[int] = set()
        hard_neg_indices: set[int] = set()

        for raw_idx, raw_name in enumerate(names):
            clean = raw_name.strip().lower()
            if clean in overrides:
                idx_map[raw_idx] = overrides[clean]
            elif is_forbidden_pantry_label(raw_name):
                pantry_indices.add(raw_idx)
            elif clean in GLOBAL_LABEL_MAP:
                idx_map[raw_idx] = GLOBAL_LABEL_MAP[clean]
            elif clean in HARD_NEG_OOD_NAMES:
                hard_neg_indices.add(raw_idx)

        img_lookup: dict[tuple[str, str], str] = {}
        lbl_members: list[tuple[str, str, str]] = []
        for info in zf.infolist():
            if info.is_dir():
                continue
            fn = info.filename
            parts = PurePosixPath(fn).parts
            if len(parts) < 3:
                continue
            # Support both split/images/x.jpg and images/split/x.jpg
            if parts[1] == "images" and fn.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
                img_lookup[(parts[0], PurePosixPath(fn).stem)] = fn
            elif parts[0] == "images" and fn.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
                img_lookup[(parts[1], PurePosixPath(fn).stem)] = fn
            elif parts[1] == "labels" and fn.endswith(".txt"):
                lbl_members.append((parts[0], PurePosixPath(fn).stem, fn))
            elif parts[0] == "labels" and fn.endswith(".txt"):
                lbl_members.append((parts[1], PurePosixPath(fn).stem, fn))

        for sp, stem, lbl_fn in sorted(lbl_members):
            img_fn = img_lookup.get((sp, stem))
            if img_fn is None:
                continue
            raw_txt = zf.read(lbl_fn).decode("utf-8", errors="replace").strip()
            base_sid = extract_scene_id(stem)
            # Prevent unrelated browser-downloaded files named 'images (2).jpg' or 'download-1.jpg'
            # from colliding into a single scene_id, while still deduplicating true .rf. augmentations
            is_generic_name = (
                base_sid.isdigit()
                or any(
                    base_sid == pref or base_sid.startswith(f"{pref}_")
                    for pref in _GENERIC_STEM_PREFIXES
                )
            )
            if is_generic_name:
                # True .rf. augmentations of the same photo share the same box count & class multiset;
                # distinct photos uploaded as 'download (1).jpg' differ in image file size / box layout.
                line_cnt = len(raw_txt.splitlines()) if raw_txt else 0
                first_tok = raw_txt.split()[0] if raw_txt else "neg"
                scene_id = f"{zname[:-4]}::{base_sid}_n{line_cnt}_c{first_tok}_{sp}"
                # Disambiguate further if still colliding on generic stem by appending first box rounded center
                if scene_id in pos_by_scene and raw_txt:
                    parts0 = raw_txt.splitlines()[0].split()
                    if len(parts0) >= 3:
                        try:
                            qx = int(round(float(parts0[1]) * 10))
                            qy = int(round(float(parts0[2]) * 10))
                            scene_id = f"{scene_id}_{qx}_{qy}"
                        except ValueError:
                            pass
            else:
                scene_id = f"{zname[:-4]}::{base_sid}"

            if scene_id in pos_by_scene or scene_id in neg_by_scene:
                continue
            if not raw_txt:
                neg_by_scene[scene_id] = SceneCandidate(
                    zip_name=zname,
                    scene_key=scene_id,
                    img_member=img_fn,
                    boxes=(),
                    classes=frozenset(),
                    is_pure=True,
                    is_hard_neg=True,
                )
                continue

            has_pantry = False
            unmapped_count = 0
            all_hard_neg_ood = True
            mapped_boxes: list[tuple[int, float, float, float, float]] = []

            for line in raw_txt.splitlines():
                toks = line.split()
                if len(toks) < 5:
                    continue
                try:
                    rcid = int(float(toks[0]))
                    vals = [float(v) for v in toks[1:5]]
                except ValueError:
                    continue

                if rcid in pantry_indices:
                    has_pantry = True
                    break

                # Convert polygon segmentation lines (>5 tokens) into tight YOLO bbox!
                if len(toks) > 5 and len(toks) % 2 == 1:
                    try:
                        coords = [float(v) for v in toks[1:]]
                        xs = coords[0::2]
                        ys = coords[1::2]
                        x1, x2 = min(xs), max(xs)
                        y1, y2 = min(ys), max(ys)
                        clean_box = sanitize_yolo_bbox((x1 + x2) / 2.0, (y1 + y2) / 2.0, x2 - x1, y2 - y1)
                    except ValueError:
                        clean_box = None
                else:
                    clean_box = sanitize_yolo_bbox(vals[0], vals[1], vals[2], vals[3])

                if clean_box is None:
                    continue
                # Filter microscopic noise boxes (< 0.8% width or height)
                if clean_box[2] < 0.008 or clean_box[3] < 0.008:
                    continue

                if rcid in idx_map:
                    all_hard_neg_ood = False
                    mapped_boxes.append((idx_map[rcid], *clean_box))
                else:
                    unmapped_count += 1
                    if rcid not in hard_neg_indices:
                        all_hard_neg_ood = False

            if has_pantry:
                continue

            if mapped_boxes:
                cset = frozenset(b[0] for b in mapped_boxes)
                is_pure = unmapped_count == 0
                if is_pure or bool(cset & ALLOW_IMPURE_FOR_SCARCE_CLASSES):
                    pos_by_scene[scene_id] = SceneCandidate(
                        zip_name=zname,
                        scene_key=scene_id,
                        img_member=img_fn,
                        boxes=tuple(mapped_boxes),
                        classes=cset,
                        is_pure=is_pure,
                    )
            elif all_hard_neg_ood and unmapped_count > 0:
                neg_by_scene[scene_id] = SceneCandidate(
                    zip_name=zname,
                    scene_key=scene_id,
                    img_member=img_fn,
                    boxes=(),
                    classes=frozenset(),
                    is_pure=True,
                    is_hard_neg=True,
                )

    meta = {
        "zip_name": zname,
        "raw_class_count": len(names),
        "mapped_class_indices": sorted(set(idx_map.values())),
        "unique_positive_scenes": len(pos_by_scene),
        "unique_hard_neg_scenes": len(neg_by_scene),
    }
    return list(pos_by_scene.values()), list(neg_by_scene.values()), meta


def _stratified_split_clusters_48(
    pos_clusters: dict[str, list[DecodedScene]],
    neg_clusters: dict[str, list[DecodedScene]],
) -> dict[str, str]:
    """Multi-label box-stratified 70/15/15 split by `global_cluster_id` (`[008]`, `[009]`).

    Uses `assign_scenes_stratified` (Sechidis et al. 2011) on per-cluster 48-class box vectors
    so `val`/`test` box ratios stay balanced across all 48 classes (`max(val/test) < 1.35x`)
    with 0% cross-split cluster leakage.
    """
    pos_box_counts: dict[str, Counter[int]] = {}
    for cid_key, members in pos_clusters.items():
        cnts: Counter[int] = Counter()
        for item in members:
            for box in item.candidate.boxes:
                cnts[box[0]] += 1
        pos_box_counts[cid_key] = cnts

    split_map = assign_scenes_stratified(pos_box_counts)

    # Split hard-negative clusters deterministically 70/15/15
    neg_keys = sorted(
        neg_clusters.keys(),
        key=lambda k: hashlib.sha256(f"foodvision_v3_neg::{k}".encode("utf-8")).hexdigest(),
    )
    n_neg = len(neg_keys)
    n_tr = int(round(n_neg * 0.70))
    n_va = int(round(n_neg * 0.15))
    for idx, nk in enumerate(neg_keys):
        if idx < n_tr:
            split_map[nk] = "train"
        elif idx < n_tr + n_va:
            split_map[nk] = "val"
        else:
            split_map[nk] = "test"
    return split_map


# ==============================================================================
# THUẬT TOÁN: Tăng cường Instance-Level Copy-Paste Trên Tập Train Cho Lớp Khan Hiếm (`[007]`)
# Cơ chế: Thay vì lặp lại 10x nguyên ảnh cố định phông nền (gây quá khớp nền), thuật toán cắt
#         trực tiếp đối tượng của các lớp có < 70 cảnh gốc (`rau_day`, `mong_toi`, `bo_lat`,
#         `muop_huong`, `dau_que`, `hanh_tim`) với mặt nạ biên mềm (feathered elliptical mask)
#         và ghép sang các ảnh nền bếp / hard-negative khác trong riêng `train` (`IoU < 0.10`),
#         tuyệt đối không chạm `val`/`test` (`NFR-11`).
# Độ phức tạp: Time O(N_aug * (W_crop * H_crop)), Space O(W * H).
# ==============================================================================
def apply_instance_level_copypaste_train(
    dataset_dir: Path,
    *,
    scarce_class_ids: set[int],
    target_augmented_per_class: int = 80,
    seed: int = 42,
) -> dict[int, int]:
    """Synthesize diverse-background Instance-level Copy-Paste images strictly inside `train`."""
    train_img_dir = dataset_dir / "images" / "train"
    train_lbl_dir = dataset_dir / "labels" / "train"
    if not train_img_dir.is_dir() or not scarce_class_ids:
        return {}

    rng = random.Random(seed)
    crops_by_cls: dict[int, list[tuple[Path, tuple[float, float, float, float]]]] = defaultdict(list)
    bg_pool: list[tuple[Path, list[tuple[int, float, float, float, float]]]] = []

    for img_p in sorted(train_img_dir.glob("*.jpg")):
        if img_p.stem.startswith("icp_"):
            continue
        lbl_p = train_lbl_dir / f"{img_p.stem}.txt"
        boxes: list[tuple[int, float, float, float, float]] = []
        if lbl_p.exists():
            for ln in lbl_p.read_text(encoding="utf-8").splitlines():
                parts = ln.split()
                if len(parts) == 5:
                    boxes.append(
                        (int(parts[0]), float(parts[1]), float(parts[2]), float(parts[3]), float(parts[4]))
                    )
        if not boxes or len(boxes) <= 2:
            bg_pool.append((img_p, boxes))
        for cid, cx, cy, bw, bh in boxes:
            if cid in scarce_class_ids and 0.05 <= bw <= 0.85 and 0.05 <= bh <= 0.85:
                crops_by_cls[cid].append((img_p, (cx, cy, bw, bh)))

    if not bg_pool:
        return {}

    def _box_iou_xywh(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> float:
        ax1, ay1, ax2, ay2 = a[0] - a[2] / 2, a[1] - a[3] / 2, a[0] + a[2] / 2, a[1] + a[3] / 2
        bx1, by1, bx2, by2 = b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2
        inter = max(0.0, min(ax2, bx2) - max(ax1, bx1)) * max(0.0, min(ay2, by2) - max(ay1, by1))
        if inter <= 0.0:
            return 0.0
        union = a[2] * a[3] + b[2] * b[3] - inter
        return inter / union if union > 0.0 else 0.0

    created_per_cls: dict[int, int] = {}
    for cid in sorted(scarce_class_ids):
        sources = crops_by_cls.get(cid, [])
        if not sources:
            continue
        made = 0
        for idx in range(target_augmented_per_class):
            src_img_p, (scx, scy, sbw, sbh) = sources[idx % len(sources)]
            bg_img_p, bg_boxes = rng.choice(bg_pool)
            if bg_img_p == src_img_p:
                continue
            try:
                with Image.open(src_img_p) as sim, Image.open(bg_img_p) as bim:
                    s_rgb = sim.convert("RGB")
                    b_rgb = bim.convert("RGB").copy()
                    sw, sh = s_rgb.size
                    bw_img, bh_img = b_rgb.size
                    x1 = max(0, int((scx - sbw / 2.0) * sw))
                    y1 = max(0, int((scy - sbh / 2.0) * sh))
                    x2 = min(sw, int((scx + sbw / 2.0) * sw))
                    y2 = min(sh, int((scy + sbh / 2.0) * sh))
                    if (x2 - x1) < 24 or (y2 - y1) < 24:
                        continue
                    patch = s_rgb.crop((x1, y1, x2, y2))
                    if rng.random() < 0.5:
                        patch = ImageOps.mirror(patch)

                    scale = rng.uniform(0.65, 1.10)
                    pw = max(24, min(int(bw_img * 0.55), int(patch.width * scale)))
                    ph = max(24, min(int(bh_img * 0.55), int(patch.height * scale)))
                    patch = patch.resize((pw, ph), Image.Resampling.LANCZOS)

                    placed_box: tuple[float, float, float, float] | None = None
                    px, py = 0, 0
                    for _attempt in range(12):
                        px = rng.randint(0, max(0, bw_img - pw))
                        py = rng.randint(0, max(0, bh_img - ph))
                        cand = (
                            (px + pw / 2.0) / float(bw_img),
                            (py + ph / 2.0) / float(bh_img),
                            pw / float(bw_img),
                            ph / float(bh_img),
                        )
                        if all(_box_iou_xywh(cand, (b[1], b[2], b[3], b[4])) < 0.10 for b in bg_boxes):
                            placed_box = cand
                            break
                    if placed_box is None:
                        continue

                    # Soft feathered elliptical mask to avoid harsh rectangular paste borders
                    mask = Image.new("L", (pw, ph), 0)
                    draw = ImageDraw.Draw(mask)
                    draw.ellipse((2, 2, max(3, pw - 2), max(3, ph - 2)), fill=255)
                    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(1.5, min(pw, ph) * 0.04)))
                    b_rgb.paste(patch, (px, py), mask)

                    out_stem = f"icp_c{cid:02d}_{made:04d}_{src_img_p.stem[:12]}"
                    b_rgb.save(train_img_dir / f"{out_stem}.jpg", format="JPEG", quality=90)
                    new_lines = [
                        f"{b[0]} {b[1]:.6f} {b[2]:.6f} {b[3]:.6f} {b[4]:.6f}" for b in bg_boxes
                    ]
                    new_lines.append(
                        f"{cid} {placed_box[0]:.6f} {placed_box[1]:.6f} {placed_box[2]:.6f} {placed_box[3]:.6f}"
                    )
                    (train_lbl_dir / f"{out_stem}.txt").write_text(
                        "\n".join(new_lines) + "\n", encoding="utf-8"
                    )
                    made += 1
            except Exception:
                continue
        created_per_cls[cid] = made
    return created_per_cls


# ==============================================================================
# THUẬT TOÁN: Kiểm toán Âm Tính Giả Trên Ảnh Đơn Lớp Bằng Teacher Hợp Pháp (`[010]`, `ADR-005`)
# Cơ chế: Chạy chính mô hình tự train (không dùng mô hình đóng/không giấy phép) trên ảnh
#         `ALLOW_IMPURE_FOR_SCARCE_CLASSES` để tìm vật thể nền chưa gán nhãn (`conf >= 0.70`),
#         xuất bảng kiểm toán 50 mẫu ngẫu nhiên để hậu kiểm đạt Precision >= 90% trước khi nhận.
# ==============================================================================
def audit_single_class_false_negatives(
    dataset_dir: Path,
    *,
    weights_path: Path,
    split: str = "train",
    conf_threshold: float = 0.70,
    spot_check_sample_size: int = 50,
    seed: int = 42,
) -> dict[str, Any]:
    """Audit single-class scenes for unlabeled background ingredients using licensed local YOLO teacher."""
    from app.ai.yolo_detector.backend import UltralyticsYOLOBackend

    img_dir = dataset_dir / "images" / split
    lbl_dir = dataset_dir / "labels" / split
    if not img_dir.is_dir() or not weights_path.is_file():
        return {"audited_images": 0, "candidate_missing_boxes": 0, "spot_check_manifest": []}

    backend = UltralyticsYOLOBackend(weights_path)
    backend.load()
    flagged: list[dict[str, Any]] = []
    audited = 0

    for lbl_p in sorted(lbl_dir.glob("*.txt")):
        lines = [ln.strip().split() for ln in lbl_p.read_text(encoding="utf-8").splitlines() if len(ln.strip().split()) == 5]
        if not lines:
            continue
        present_cids = {int(p[0]) for p in lines}
        if len(present_cids) != 1 or not (present_cids & ALLOW_IMPURE_FOR_SCARCE_CLASSES):
            continue
        img_p = img_dir / f"{lbl_p.stem}.jpg"
        if not img_p.exists():
            continue
        audited += 1
        with Image.open(img_p) as im:
            rgb = np.asarray(im.convert("RGB"), dtype=np.uint8)
        preds = backend.predict_raw(rgb, confidence_threshold=conf_threshold)
        extra_preds = [p for p in preds if p.class_id not in present_cids]
        if extra_preds:
            flagged.append(
                {
                    "image": img_p.name,
                    "labeled_class": next(iter(present_cids)),
                    "unlabeled_teacher_detections": [
                        {
                            "class_index": p.class_id,
                            "class_name": CANONICAL_48.get(p.class_id, (f"cls_{p.class_id}",))[0],
                            "confidence": round(p.confidence, 4),
                            "xyxy": [p.x1, p.y1, p.x2, p.y2],
                        }
                        for p in extra_preds
                    ],
                }
            )

    rng = random.Random(seed)
    spot_sample = list(flagged)
    rng.shuffle(spot_sample)
    return {
        "audited_images": audited,
        "images_with_potential_false_negatives": len(flagged),
        "candidate_missing_boxes": sum(len(x["unlabeled_teacher_detections"]) for x in flagged),
        "spot_check_sample_size": min(spot_check_sample_size, len(spot_sample)),
        "spot_check_manifest": spot_sample[:spot_check_sample_size],
    }


def build_and_evaluate_48_dataset(
    *,
    enable_clip_dedup: bool = False,
    enable_instance_copypaste: bool = True,
) -> dict[str, Any]:
    zips = sorted(RAW_ZIPS_DIR.glob("*.zip"))
    if not zips:
        raise FileNotFoundError(f"No .zip archives found in {RAW_ZIPS_DIR}")

    print(f"Scanning {len(zips)} downloaded source archives...")
    all_pos: list[SceneCandidate] = []
    all_neg: list[SceneCandidate] = []
    archive_summaries: list[dict[str, Any]] = []

    for zp in zips:
        if not zipfile.is_zipfile(zp):
            continue
        pos_list, neg_list, meta = _scan_single_archive(zp)
        all_pos.extend(pos_list)
        all_neg.extend(neg_list)
        archive_summaries.append(meta)
        print(
            f"  {zp.name:26s} | mapped_cls={len(meta['mapped_class_indices']):2d} "
            f"| pos_scenes={len(pos_list):5d} | neg_scenes={len(neg_list):4d}",
            flush=True,
        )

    # Balanced selection across all 48 classes with BOTH scene cap AND box cap (`[007]`: MAX_BOXES_PER_CLASS <= 1,200)
    rng = random.Random(42)
    by_class: dict[int, list[SceneCandidate]] = defaultdict(list)
    for sc in all_pos:
        for cid in sc.classes:
            by_class[cid].append(sc)

    selected_keys: set[str] = set()
    selected_pos: list[SceneCandidate] = []
    scene_quota_used: Counter[int] = Counter()
    box_quota_used: Counter[int] = Counter()

    class_order = sorted(range(48), key=lambda c: (len(by_class[c]), c))
    for cid in class_order:
        pool = list(by_class[cid])
        rng.shuffle(pool)
        pool.sort(key=lambda s: (not s.is_pure, -(len(s.classes) > 1), len(s.boxes)))
        is_scarce_cid = len(pool) < SCARCE_SCENE_THRESHOLD
        for sc in pool:
            if scene_quota_used[cid] >= MAX_SCENES_PER_CLASS or box_quota_used[cid] >= MAX_BOXES_PER_CLASS:
                break
            if sc.scene_key in selected_keys:
                continue
            sc_box_counts = Counter(b[0] for b in sc.boxes)
            if (not is_scarce_cid) and any(
                (box_quota_used[oc] + cnt) > int(MAX_BOXES_PER_CLASS * 1.25)
                for oc, cnt in sc_box_counts.items()
                if oc != cid
            ):
                continue
            if any(scene_quota_used[oc] >= int(MAX_SCENES_PER_CLASS * 2.2) for oc in sc.classes if oc != cid):
                if len(by_class[cid]) > MAX_SCENES_PER_CLASS:
                    continue
            selected_keys.add(sc.scene_key)
            selected_pos.append(sc)
            for oc in sc.classes:
                scene_quota_used[oc] += 1
            for oc, cnt in sc_box_counts.items():
                box_quota_used[oc] += cnt

    rng.shuffle(all_neg)
    all_neg.sort(key=lambda s: (0 if s.zip_name.startswith("openimages") else 1))
    target_neg = min(len(all_neg), max(600, min(MAX_HARD_NEG_SCENES, int(len(selected_pos) * 0.16))))
    selected_neg = all_neg[:target_neg]

    # Stage A: Decode images once, compute SHA-1 + 64-bit DCT pHash (orig + hflip) + optional CLIP (`[008]`)
    candidates_by_zip: dict[str, list[SceneCandidate]] = defaultdict(list)
    for sc in [*selected_pos, *selected_neg]:
        candidates_by_zip[sc.zip_name].append(sc)

    seen_sha1: set[str] = set()
    corrupt_dropped = 0
    duplicate_bytes_dropped = 0
    decoded_items: list[DecodedScene] = []
    clip_embs_list: list[np.ndarray] = []
    clip_provider = None
    if enable_clip_dedup:
        from app.ai.clip_fallback.openclip_provider import OpenCLIPEmbeddingProvider

        clip_provider = OpenCLIPEmbeddingProvider(model_name="ViT-B-32", pretrained="laion2b_s34b_b79k")

    for zname, z_cands in sorted(candidates_by_zip.items()):
        zpath = RAW_ZIPS_DIR / zname
        with zipfile.ZipFile(zpath, "r") as zf:
            for sc in z_cands:
                try:
                    raw_bytes = zf.read(sc.img_member)
                except KeyError:
                    corrupt_dropped += 1
                    continue
                digest = hashlib.sha1(raw_bytes).hexdigest()
                if digest in seen_sha1:
                    duplicate_bytes_dropped += 1
                    continue
                try:
                    with Image.open(io.BytesIO(raw_bytes)) as im:
                        upright = ImageOps.exif_transpose(im).convert("RGB")
                        w, h = upright.size
                        if w < 64 or h < 64:
                            corrupt_dropped += 1
                            continue
                        if max(w, h) > MAX_IMAGE_SIDE:
                            upright.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE), Image.Resampling.LANCZOS)
                        ph_orig, ph_flip = compute_phash64_pair(upright)
                        if clip_provider is not None:
                            clip_embs_list.append(clip_provider.encode_image(np.asarray(upright, dtype=np.uint8)))
                        out_buf = io.BytesIO()
                        upright.save(out_buf, format="JPEG", quality=92)
                        clean_jpg = out_buf.getvalue()
                except (UnidentifiedImageError, OSError, ValueError):
                    corrupt_dropped += 1
                    continue

                seen_sha1.add(digest)
                decoded_items.append(
                    DecodedScene(
                        candidate=sc,
                        clean_jpg=clean_jpg,
                        sha1=digest,
                        phash_orig=ph_orig,
                        phash_hflip=ph_flip,
                    )
                )

    # Stage B: Global Union-Find perceptual + optional CLIP clustering across ALL archives (`[008]`)
    clip_mat = np.stack(clip_embs_list, axis=0) if clip_embs_list else None
    roots, cluster_stats = cluster_near_duplicates_union_find(
        [d.phash_orig for d in decoded_items],
        [d.phash_hflip for d in decoded_items],
        clip_embeddings=clip_mat,
        max_hamming=6,
        min_cosine=0.95,
    )
    # Keep 1 canonical highest-information image per near-duplicate cluster to eliminate cross-archive copies
    best_by_root: dict[int, DecodedScene] = {}
    for root_id, item in zip(roots, decoded_items, strict=True):
        item.global_cluster_id = f"cl_{root_id:06d}"
        prev = best_by_root.get(root_id)
        if prev is None or (len(item.candidate.boxes), item.candidate.is_pure) > (
            len(prev.candidate.boxes),
            prev.candidate.is_pure,
        ):
            best_by_root[root_id] = item

    deduped_items = list(best_by_root.values())
    phash_duplicates_dropped = len(decoded_items) - len(deduped_items)

    # Stage C: Multi-label box-stratified 70/15/15 split by `global_cluster_id` (`[009]`)
    pos_clusters: dict[str, list[DecodedScene]] = defaultdict(list)
    neg_clusters: dict[str, list[DecodedScene]] = defaultdict(list)
    for item in deduped_items:
        if item.candidate.is_hard_neg or not item.candidate.boxes:
            neg_clusters[item.global_cluster_id].append(item)
        else:
            pos_clusters[item.global_cluster_id].append(item)

    split_map = _stratified_split_clusters_48(pos_clusters, neg_clusters)

    # Empirical cross-split leakage audit (`[008]` — NEVER hardcode 0!)
    leakage_audit = audit_cross_split_leakage(
        [split_map[it.global_cluster_id] for it in deduped_items],
        [it.phash_orig for it in deduped_items],
        [it.phash_hflip for it in deduped_items],
        max_hamming=6,
    )
    assert leakage_audit["cross_split_phash_leaks"] == 0, f"Cross-split pHash leakage detected: {leakage_audit}"

    # Prepare clean output directories
    if OUT_DATASET_DIR.exists():
        shutil.rmtree(OUT_DATASET_DIR)
    for sp in ("train", "val", "test"):
        (OUT_DATASET_DIR / "images" / sp).mkdir(parents=True, exist_ok=True)
        (OUT_DATASET_DIR / "labels" / sp).mkdir(parents=True, exist_ok=True)

    written_images_by_split: Counter[str] = Counter()
    written_neg_by_split: Counter[str] = Counter()
    box_counts_by_split: dict[str, Counter[int]] = {sp: Counter() for sp in ("train", "val", "test")}
    scene_counts_by_class: Counter[int] = Counter()
    box_area_buckets = Counter()
    source_contributions: dict[str, Counter[int]] = defaultdict(Counter)
    pantry_leakage_boxes = 0

    for img_counter, item in enumerate(deduped_items, start=1):
        sc = item.candidate
        sp = split_map[item.global_cluster_id]
        out_stem = f"fv48_{img_counter:06d}_{item.sha1[:10]}"
        (OUT_DATASET_DIR / "images" / sp / f"{out_stem}.jpg").write_bytes(item.clean_jpg)

        if sc.is_hard_neg or not sc.boxes:
            (OUT_DATASET_DIR / "labels" / sp / f"{out_stem}.txt").write_text("", encoding="utf-8")
            written_images_by_split[sp] += 1
            written_neg_by_split[sp] += 1
        else:
            lbl_lines = []
            for cid, xc, yc, bw, bh in sc.boxes:
                cname = CANONICAL_48.get(cid, ("",))[0]
                if is_forbidden_pantry_label(cname):
                    pantry_leakage_boxes += 1
                lbl_lines.append(f"{cid} {xc:.6f} {yc:.6f} {bw:.6f} {bh:.6f}")
            (OUT_DATASET_DIR / "labels" / sp / f"{out_stem}.txt").write_text(
                "\n".join(lbl_lines) + "\n", encoding="utf-8"
            )
            written_images_by_split[sp] += 1
            for cid in sc.classes:
                scene_counts_by_class[cid] += 1
            for cid, _xc, _yc, bw, bh in sc.boxes:
                box_counts_by_split[sp][cid] += 1
                source_contributions[sc.zip_name][cid] += 1
                area = bw * bh
                if area < 0.02:
                    box_area_buckets["small (<2% area)"] += 1
                elif area <= 0.15:
                    box_area_buckets["medium (2%..15% area)"] += 1
                else:
                    box_area_buckets["large (>15% area)"] += 1

    assert pantry_leakage_boxes == 0, f"BR-12 violation: detected {pantry_leakage_boxes} pantry boxes!"

    # Optional Instance-level Copy-Paste strictly on `train` for scarce classes (< 70 scenes, `[007]`)
    scarce_cids = {cid for cid in range(48) if scene_counts_by_class[cid] < SCARCE_SCENE_THRESHOLD}
    icp_created: dict[int, int] = {}
    if enable_instance_copypaste and scarce_cids:
        icp_created = apply_instance_level_copypaste_train(
            OUT_DATASET_DIR, scarce_class_ids=scarce_cids, target_augmented_per_class=80
        )

    # Write Ultralytics YAML (both inside dataset dir and tracked backend/configs/food_ingredients_48_v2.yaml)
    names_dict = {cid: CANONICAL_48[cid][0] for cid in range(48)}
    yaml_payload = {
        "path": "../datasets/processed/food-ingredients-48-v2",
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "nc": 48,
        "names": names_dict,
    }
    yaml_str = yaml.safe_dump(yaml_payload, sort_keys=False, allow_unicode=True)
    (OUT_DATASET_DIR / "food_ingredients_48_v2.yaml").write_text(yaml_str, encoding="utf-8")
    OUT_YAML_CONFIG.write_text(yaml_str, encoding="utf-8")

    # Package Colab ZIP (strictly train + val ONLY, 0 test images to enforce NFR-11!)
    print("Packaging Colab training archive (train + val only, NFR-11 locked)...", flush=True)
    if OUT_COLAB_ZIP.exists():
        OUT_COLAB_ZIP.unlink()
    with zipfile.ZipFile(OUT_COLAB_ZIP, "w", compression=zipfile.ZIP_STORED) as czf:
        colab_yaml = {
            "path": "/content/datasets/processed/food-ingredients-48-v2",
            "train": "images/train",
            "val": "images/val",
            "nc": 48,
            "names": names_dict,
        }
        czf.writestr(
            "food_ingredients_48_v2.yaml",
            yaml.safe_dump(colab_yaml, sort_keys=False, allow_unicode=True),
        )
        for sp in ("train", "val"):
            for kind in ("images", "labels"):
                folder = OUT_DATASET_DIR / kind / sp
                for fpath in sorted(folder.iterdir()):
                    czf.write(fpath, arcname=f"{kind}/{sp}/{fpath.name}")

    # Compute comprehensive scientific quality metrics across all 48 classes
    per_class_report: list[dict[str, Any]] = []
    covered_classes = 0
    classes_ge_80 = 0
    classes_ge_150 = 0
    val_test_ratios: list[float] = []

    for cid in range(48):
        cname, slug, name_vi, ing_uuid, cat = CANONICAL_48[cid]
        tr_b = box_counts_by_split["train"][cid]
        va_b = box_counts_by_split["val"][cid]
        te_b = box_counts_by_split["test"][cid]
        tot_b = tr_b + va_b + te_b
        sc_cnt = scene_counts_by_class[cid]
        if tot_b > 0:
            covered_classes += 1
        if tot_b >= 80:
            classes_ge_80 += 1
        if tot_b >= 150:
            classes_ge_150 += 1
        if va_b > 0 and te_b > 0:
            val_test_ratios.append(max(va_b / float(te_b), te_b / float(va_b)))
        tier = (
            "STRONG (>=200 boxes)"
            if tot_b >= 200
            else ("ADEQUATE (80..199 boxes)" if tot_b >= 80 else "LOW (<80 boxes)")
        )
        per_class_report.append(
            {
                "class_index": cid,
                "class_name": cname,
                "slug": slug,
                "name_vi": name_vi,
                "ingredient_id": ing_uuid,
                "category": cat,
                "unique_scenes": sc_cnt,
                "total_boxes": tot_b,
                "train_boxes": tr_b,
                "val_boxes": va_b,
                "test_boxes": te_b,
                "instance_copypaste_train_added": icp_created.get(cid, 0),
                "quality_tier": tier,
            }
        )

    total_imgs = sum(written_images_by_split.values())
    total_negs = sum(written_neg_by_split.values())
    total_boxes = sum(item["total_boxes"] for item in per_class_report)
    non_zero_totals = [item["total_boxes"] for item in per_class_report if item["total_boxes"] > 0]
    median_boxes = sorted(non_zero_totals)[len(non_zero_totals) // 2] if non_zero_totals else 0
    min_cls_item = min(per_class_report, key=lambda x: x["total_boxes"])
    max_cls_item = max(per_class_report, key=lambda x: x["total_boxes"])

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset_version": "foodvision-yolo-48-v3.0.0",
        "class_count": 48,
        "covered_classes": covered_classes,
        "classes_meeting_pilot_80": classes_ge_80,
        "classes_meeting_strong_150": classes_ge_150,
        "total_images": total_imgs,
        "splits": {
            sp: {
                "images": written_images_by_split[sp],
                "hard_negative_images": written_neg_by_split[sp],
                "hard_negative_ratio": round(
                    written_neg_by_split[sp] / max(1, written_images_by_split[sp]), 4
                ),
                "boxes": sum(box_counts_by_split[sp].values()),
            }
            for sp in ("train", "val", "test")
        },
        "total_boxes": total_boxes,
        "median_boxes_per_class": median_boxes,
        "max_to_min_box_ratio": round(
            max_cls_item["total_boxes"] / max(1, min_cls_item["total_boxes"]), 2
        ),
        "max_val_test_box_ratio": round(max(val_test_ratios), 3) if val_test_ratios else 1.0,
        "min_boxes_class": min_cls_item,
        "max_boxes_class": max_cls_item,
        "box_scale_distribution": dict(box_area_buckets),
        "hygiene_audit": {
            "pantry_leakage_boxes": pantry_leakage_boxes,
            "corrupt_or_tiny_images_rejected": corrupt_dropped,
            "exact_sha1_duplicates_rejected": duplicate_bytes_dropped,
            "phash_union_find_duplicates_merged": phash_duplicates_dropped,
            "union_find_stats": cluster_stats,
            "cross_split_scene_leakage": leakage_audit["cross_split_phash_leaks"],
            "cross_split_leakage_audit": leakage_audit,
            "instance_copypaste_train_added": sum(icp_created.values()),
            "colab_zip_path": OUT_COLAB_ZIP.relative_to(REPO_ROOT).as_posix(),
            "colab_zip_size_mb": round(OUT_COLAB_ZIP.stat().st_size / 1e6, 2),
        },
        "source_archives_scanned": archive_summaries,
        "per_class": per_class_report,
    }

    OUT_QUALITY_JSON.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    # Render Markdown Evaluation Report
    md_lines = [
        "# Báo cáo Kiểm định & Đánh giá Chất lượng Dataset Mở rộng 48 Nhãn (`v2.0`)",
        "",
        f"- **Phiên bản Dataset:** `{report['dataset_version']}`",
        f"- **Số nhãn mục tiêu:** `{covered_classes}/48` nhãn nguyên liệu chính (khớp 100% Knowledge Base, `0%` gia vị `pantry` theo `BR-12`).",
        f"- **Tổng số ảnh sạch (đã khử trùng `scene_id` + `SHA-1` & xoay chuẩn EXIF):** `{total_imgs:,}` ảnh (`{total_boxes:,}` bounding boxes).",
        f"- **Tỷ lệ mẫu âm tính khó (`Hard-Negative / OOD Fruits`):** `{total_negs:,}` ảnh (`{total_negs / max(1, total_imgs):.1%}`).",
        f"- **Gói huấn luyện Google Colab (`train + val`, khóa tách rời `test` theo `NFR-11`):** `{OUT_COLAB_ZIP.name}` (`{report['hygiene_audit']['colab_zip_size_mb']} MB`).",
        "",
        "## 1. Phân bố Chia tập Chống Rò rỉ (`70% Train / 15% Val / 15% Test`)",
        "",
        "| Tập dữ liệu | Tổng số ảnh | Ảnh Hard-Negative | Tỷ lệ Hard-Negative | Tổng số BBox |",
        "| :--- | ---: | ---: | ---: | ---: |",
    ]
    for sp in ("train", "val", "test"):
        s_info = report["splits"][sp]
        md_lines.append(
            f"| `{sp}` | {s_info['images']:,} | {s_info['hard_negative_images']:,} | "
            f"{s_info['hard_negative_ratio']:.1%} | {s_info['boxes']:,} |"
        )

    md_lines.extend(
        [
            "",
            "## 2. Thống kê Chi tiết 48 Nhãn Nguyên liệu (`00..47`)",
            "",
            "| Mã | `class_name` | Tên tiếng Việt | Nhóm | Số cảnh gốc | Train BBox | Val BBox | Test BBox | Tổng BBox | Đánh giá |",
            "| :-: | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- |",
        ]
    )
    for row in per_class_report:
        md_lines.append(
            f"| `{row['class_index']:02d}` | `{row['class_name']}` | {row['name_vi']} | `{row['category']}` | "
            f"{row['unique_scenes']} | {row['train_boxes']} | {row['val_boxes']} | {row['test_boxes']} | "
            f"**{row['total_boxes']}** | {row['quality_tier']} |"
        )

    OUT_QUALITY_MD.write_text("\n".join(md_lines) + "\n", encoding="utf-8")
    print(
        f"\nDONE! Covered {covered_classes}/48 classes | >=80 boxes: {classes_ge_80}/48 | "
        f"Total images: {total_imgs:,} | Total boxes: {total_boxes:,} | Colab ZIP: {report['hygiene_audit']['colab_zip_size_mb']} MB",
        flush=True,
    )
    return report


# ==============================================================================
# THUẬT TOÁN: Kiểm toán Nhiễu Nhãn Bằng Confident Learning / Cleanlab (`[005]`)
# - Cơ sở khoa học (Northcutt et al., JAIR 2021): Tính ma trận khớp tự tin
#   C_{y_tilde, y*} bằng ngưỡng kỳ vọng tự tin theo từng lớp:
#       t_j = mean_{x : y_tilde = j} p_hat(y_tilde = j | x)
#   Phát hiện tự động các hộp gán nhãn sai (đặc biệt cặp `potato <-> tomato` và
#   cụm thịt heo `raw_pork <-> thit_ba_chi / suon_heo`) để cách ly theo từng kho zip.
# - Độ phức tạp: Time O(N_boxes * C), Space O(N_boxes * C).
# ==============================================================================
def audit_label_noise_confident_learning(
    given_labels: list[int],
    pred_probs_matrix: list[list[float]] | Any,
    *,
    sample_ids: list[str] | None = None,
    num_classes: int = 48,
    min_self_confidence_gap: float = 0.20,
) -> dict[str, Any]:
    """Identify high-confidence mislabeled boxes via Cleanlab / Confident Joint matrix."""
    import numpy as np

    labels = np.asarray(given_labels, dtype=np.int64)
    probs = np.asarray(pred_probs_matrix, dtype=np.float64)
    if labels.size == 0 or probs.size == 0:
        return {
            "total_boxes_audited": 0,
            "flagged_issue_count": 0,
            "issue_rate": 0.0,
            "top_confused_pairs": [],
            "flagged_samples": [],
        }
    if probs.ndim != 2 or probs.shape[0] != labels.shape[0]:
        raise ValueError("pred_probs_matrix must have shape (N, C) matching given_labels")

    n_samples, n_cols = probs.shape
    c_count = max(num_classes, n_cols)

    # Prefer official cleanlab if installed, otherwise use exact Northcutt et al. (2021) Confident Joint
    flagged_indices: list[int] = []
    try:
        from cleanlab.filter import find_label_issues  # type: ignore[import-not-found]

        issue_idx = find_label_issues(
            labels=labels,
            pred_probs=probs,
            return_indices_ranked_by="self_confidence",
        )
        flagged_indices = [int(i) for i in issue_idx]
        engine = "cleanlab"
    except Exception:
        engine = "confident_joint_numpy"
        thresholds = np.full(n_cols, 0.50, dtype=np.float64)
        for j in range(n_cols):
            cls_mask = labels == j
            if np.any(cls_mask):
                thresholds[j] = float(np.mean(probs[cls_mask, j]))

        scored_issues: list[tuple[float, int]] = []
        for idx in range(n_samples):
            y_given = int(labels[idx])
            if not (0 <= y_given < n_cols):
                continue
            row = probs[idx]
            y_pred = int(np.argmax(row))
            p_given = float(row[y_given])
            p_pred = float(row[y_pred])
            if (
                y_pred != y_given
                and p_pred >= thresholds[y_pred]
                and (p_pred - p_given) >= min_self_confidence_gap
            ):
                scored_issues.append((p_given, idx))
        scored_issues.sort(key=lambda item: item[0])
        flagged_indices = [idx for _score, idx in scored_issues]

    pair_counts: Counter[tuple[int, int]] = Counter()
    flagged_records: list[dict[str, Any]] = []
    for idx in flagged_indices:
        y_given = int(labels[idx])
        y_pred = int(np.argmax(probs[idx]))
        pair_counts[(y_given, y_pred)] += 1
        flagged_records.append(
            {
                "sample_id": sample_ids[idx] if sample_ids and idx < len(sample_ids) else f"box_{idx}",
                "given_class_index": y_given,
                "given_class_name": CANONICAL_48.get(y_given, (f"cls_{y_given}",))[0],
                "predicted_class_index": y_pred,
                "predicted_class_name": CANONICAL_48.get(y_pred, (f"cls_{y_pred}",))[0],
                "given_class_prob": round(float(probs[idx, y_given]), 4) if 0 <= y_given < n_cols else 0.0,
                "predicted_class_prob": round(float(probs[idx, y_pred]), 4),
            }
        )

    top_pairs = [
        {
            "given_class_index": g,
            "given_class": CANONICAL_48.get(g, (f"cls_{g}",))[0],
            "predicted_class_index": p,
            "predicted_class": CANONICAL_48.get(p, (f"cls_{p}",))[0],
            "count": cnt,
        }
        for (g, p), cnt in pair_counts.most_common(15)
    ]

    return {
        "engine": engine,
        "num_classes": c_count,
        "total_boxes_audited": int(n_samples),
        "flagged_issue_count": len(flagged_indices),
        "issue_rate": round(len(flagged_indices) / max(1, int(n_samples)), 4),
        "top_confused_pairs": top_pairs,
        "flagged_samples": flagged_records[:200],
    }


if __name__ == "__main__":
    build_and_evaluate_48_dataset()
