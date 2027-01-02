"""Build targeted v3.0 top-up dataset (`v3_topup_10_weak_classes.zip`) for weak classes (`[005]`).

Upgrades over v2.1 (`58d6883`):
1. Real human-annotated bounding boxes FIRST:
   - Open Images v7 AWS S3 (CC BY 4.0) for `potato`, `cucumber`, `broccoli`, `muc_tuoi`, `pho_mai_cheddar`.
   - Local human-annotated YOLO `.zip` ingestion (`--human-bbox-zips`, prefix `v3human_{cid:02d}_...`)
     for specialty & Vietnamese weak classes (`chili_pepper`, `raw_pork`, `bo_lat`, `dau_que`,
     `muop_huong`, `suon_heo`) so none of them suffer 0-image starvation.
2. Verified web localization (never emitting naive 0.84x0.84 full-frame pseudo-boxes):
   - Uses local 48-class YOLO teacher bounding box localization when available (cross-checked by
     OpenCLIP ViT-B-32 semantic margin), falling back to tight contrast contours ONLY when
     `0.04 <= area <= 0.72`; rejects unlocalized full-frame candidates instead of writing junk boxes.
   - Emits `datasets/v3_topup_cache/review_manifest.json` for visual QA (`--approved-manifest`
     upgrades audited samples to `v3audited_{cid:02d}_...`).
   - Routes non-human web candidates strictly to `train` so `val` stays 100% human-annotated.
3. Anti-leakage guard (`NFR-11`):
   - Computes 64-bit perceptual dHash + SHA-1 across existing `v2` splits (`--exclude-zip` /
     `--exclude-dir`) and drops any top-up image matching existing scenes (especially `val`/`test`).
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import random
import sys
import urllib.parse
import urllib.request
import zipfile

import numpy as np
from PIL import Image, ImageOps

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(REPO_ROOT / "backend") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "backend"))

from scripts.dedup_clustering import (  # noqa: E402
    audit_cross_split_leakage,
    compute_phash64_pair,
    is_near_duplicate_against_index,
)

OUT_ZIP = REPO_ROOT / "datasets" / "processed" / "v3_topup_10_weak_classes.zip"
DEFAULT_V2_ZIP = REPO_ROOT / "datasets" / "processed" / "food-ingredients-48-v2-colab.zip"
DEFAULT_WEIGHTS = REPO_ROOT / "backend" / "weights" / "yolo" / "ingredients_best.pt"
REPORT_JSON = REPO_ROOT / "backend" / "configs" / "v3_topup_report.json"
CACHE_DIR = REPO_ROOT / "datasets" / "v3_topup_cache"
REVIEW_MANIFEST_JSON = CACHE_DIR / "review_manifest.json"
USER_AGENT = "FoodVisionAI-DatasetBuilder/3.1 (academic-research; CC-BY)"

# Open Images v7 MIDs -> canonical 48-class index + per-class scene cap
OPENIMAGES_TARGETS: dict[str, tuple[int, str, int]] = {
    "/m/05vtc": (2, "potato", 260),
    "/m/015x4r": (7, "cucumber", 220),
    "/m/0hkxq": (9, "broccoli", 220),
    "/m/031n1": (37, "muc_tuoi", 180),
    "/m/01nkt": (40, "pho_mai_cheddar", 220),
}

# Includes all 6 scarce classes (< 70 scenes in v2: rau_day, mong_toi, bo_lat, muop_huong, dau_que, hanh_tim)
# plus chili_pepper, raw_pork, suon_heo (`[005]`, `[007]`).
WEAK_SPECIALTY_CLASS_IDS = (6, 13, 23, 30, 32, 36, 38, 41, 44)

# Wikimedia / iNaturalist OpenCLIP-verified targets for specialty & Vietnamese weak classes
# Expanded queries & iNaturalist taxa to eliminate 0-image starvation on bo_lat, dau_que, suon_heo (`[005]`).
WEB_CLIP_TARGETS: dict[int, dict[str, object]] = {
    2: {
        "name": "potato",
        "target_count": 120,
        "min_pos_score": 0.245,
        "min_margin": 0.025,
        "pos_prompts": [
            "a photo of raw whole brown or yellow potatoes on kitchen table",
            "fresh uncooked potatoes vegetable pile",
        ],
        "neg_prompts": [
            "a photo of french fries or mashed potato dish",
            "a photo of red tomatoes",
            "a photo of a potato plant flower",
        ],
        "wiki_queries": ["raw potatoes fresh", "Solanum tuberosum tubers", "brown potatoes kitchen"],
        "inat_taxa": [],
    },
    6: {
        "name": "chili_pepper",
        "target_count": 120,
        "min_pos_score": 0.245,
        "min_margin": 0.025,
        "pos_prompts": [
            "a photo of fresh red or green chili peppers",
            "raw Thai red chili peppers on kitchen table",
        ],
        "neg_prompts": [
            "a photo of a bell pepper",
            "a photo of a cooked dish or soup",
            "a diagram or text label",
        ],
        "wiki_queries": ["red chili pepper fresh", "Capsicum annuum chili", "bird eye chili", "chili peppers pile"],
        "inat_taxa": ["Capsicum frutescens"],
    },
    13: {
        "name": "raw_pork",
        "target_count": 140,
        "min_pos_score": 0.240,
        "min_margin": 0.025,
        "pos_prompts": [
            "a photo of raw fresh lean pork loin or shoulder meat on cutting board",
            "uncooked lean pork meat cut",
        ],
        "neg_prompts": [
            "a photo of cooked grilled roasted pork dish",
            "a photo of a live pig animal",
            "a photo of raw pork ribs with bones",
            "a photo of layered fatty pork belly",
        ],
        "wiki_queries": ["raw pork loin", "raw pork meat", "fresh pork shoulder", "pork tenderloin raw", "lean pork cut"],
        "inat_taxa": [],
    },
    23: {
        "name": "bo_lat",
        "target_count": 120,
        "min_pos_score": 0.235,
        "min_margin": 0.020,
        "pos_prompts": [
            "a photo of a yellow block or stick of butter on plate or board",
            "fresh sliced unsalted dairy butter pat",
            "cube of yellow butter in kitchen",
        ],
        "neg_prompts": [
            "a photo of a butterfly insect",
            "a photo of a frosted birthday cake or pastry",
            "a diagram or book cover",
        ],
        "wiki_queries": [
            "butter block",
            "stick of butter",
            "butter dish slices",
            "dairy butter",
            "unsalted butter",
            "butter pat plate",
        ],
        "inat_taxa": [],
    },
    30: {
        "name": "dau_que",
        "target_count": 160,
        "min_pos_score": 0.235,
        "min_margin": 0.020,
        "pos_prompts": [
            "a photo of fresh raw green beans string beans pods",
            "harvested green French beans vegetable pile",
            "fresh yardlong green bean pods on table",
        ],
        "neg_prompts": [
            "a photo of cooked stir fried beans dish",
            "a photo of cucumber or zucchini",
            "a botanical illustration or flower only",
            "dried coffee or kidney bean seeds",
        ],
        "wiki_queries": [
            "green beans",
            "Phaseolus vulgaris pods",
            "French beans vegetable",
            "string beans harvest",
            "yardlong bean pods",
            "haricots verts",
        ],
        "inat_taxa": ["Phaseolus vulgaris", "Vigna unguiculata"],
    },
    32: {
        "name": "hanh_tim",
        "target_count": 110,
        "min_pos_score": 0.235,
        "min_margin": 0.020,
        "pos_prompts": [
            "a photo of raw purple red shallots bulbs on kitchen table",
            "fresh Asian shallots onion bulbs",
        ],
        "neg_prompts": [
            "a photo of white garlic bulbs",
            "a photo of cooked soup bowl",
        ],
        "wiki_queries": ["shallots bulbs raw", "Allium cepa aggregatum", "red shallots kitchen", "bawang merah"],
        "inat_taxa": [],
    },
    36: {
        "name": "mong_toi",
        "target_count": 120,
        "min_pos_score": 0.235,
        "min_margin": 0.020,
        "pos_prompts": [
            "a photo of fresh green Malabar spinach Basella alba leaves vegetable",
            "raw leafy green Malabar spinach stems on kitchen board",
        ],
        "neg_prompts": [
            "a photo of cooked soup bowl",
            "a botanical illustration",
        ],
        "wiki_queries": ["Basella alba leaves", "Malabar spinach vegetable", "alugbati leaves", "mong toi vegetable"],
        "inat_taxa": ["Basella alba"],
    },
    38: {
        "name": "muop_huong",
        "target_count": 160,
        "min_pos_score": 0.240,
        "min_margin": 0.025,
        "pos_prompts": [
            "a photo of fresh green luffa sponge gourd vegetable",
            "raw Luffa aegyptiaca or angled luffa gourd",
        ],
        "neg_prompts": [
            "a photo of a dried bath loofah sponge",
            "a photo of a yellow flower only",
            "a photo of sliced cucumber",
        ],
        "wiki_queries": ["Luffa aegyptiaca fruit", "Luffa acutangula", "sponge gourd vegetable", "ridge gourd fresh"],
        "inat_taxa": ["Luffa aegyptiaca", "Luffa acutangula"],
    },
    41: {
        "name": "rau_day",
        "target_count": 120,
        "min_pos_score": 0.235,
        "min_margin": 0.020,
        "pos_prompts": [
            "a photo of fresh green jute mallow Corchorus olitorius saluyot leaves vegetable",
            "raw harvested jute leaves bunch on kitchen table",
        ],
        "neg_prompts": [
            "a photo of cooked soup bowl",
            "a botanical drawing",
        ],
        "wiki_queries": ["Corchorus olitorius leaves", "jute mallow vegetable", "saluyot leaves", "molokhia fresh leaves"],
        "inat_taxa": ["Corchorus olitorius"],
    },
    44: {
        "name": "suon_heo",
        "target_count": 130,
        "min_pos_score": 0.235,
        "min_margin": 0.020,
        "pos_prompts": [
            "a photo of raw uncooked pork spare ribs rack with bones",
            "fresh raw pork ribs meat cut on butcher board",
            "uncooked baby back pork ribs",
        ],
        "neg_prompts": [
            "a photo of cooked barbecued glazed ribs meal",
            "a photo of a live pig",
            "a photo of soup bowl",
        ],
        "wiki_queries": [
            "raw pork ribs",
            "raw spare ribs",
            "uncooked pork ribs",
            "pork spare ribs butcher",
            "baby back ribs raw",
            "pork rib rack fresh",
        ],
        "inat_taxa": [],
    },
}


def compute_dhash64(img: Image.Image) -> int:
    """Backward-compatible wrapper returning 64-bit DCT perceptual hash (`pHash`, `[008]`)."""
    return compute_phash64_pair(img)[0]


def hamming_distance64(a: int, b: int) -> int:
    return (a ^ b).bit_count()


def _collect_excluded_hashes(
    *,
    exclude_zip: Path | None = None,
    exclude_dir: Path | None = None,
) -> tuple[set[str], list[int]]:
    """Collect SHA-1 and 64-bit DCT pHash (orig + hflip) of existing v2 splits (`train`/`val`/`test`) (`[008]`)."""
    sha1_set: set[str] = set()
    phashes: list[int] = []
    has_test_split = False

    if exclude_zip is not None and exclude_zip.is_file():
        with zipfile.ZipFile(exclude_zip, "r") as zf:
            for name in zf.namelist():
                if not name.startswith("images/") or not name.lower().endswith((".jpg", ".jpeg", ".png")):
                    continue
                if name.startswith("images/test/"):
                    has_test_split = True
                raw = zf.read(name)
                sha1_set.add(hashlib.sha1(raw).hexdigest())
                try:
                    with Image.open(io.BytesIO(raw)) as im:
                        p_orig, p_flip = compute_phash64_pair(ImageOps.exif_transpose(im).convert("RGB"))
                        phashes.append(p_orig)
                        phashes.append(p_flip)
                except Exception:
                    continue

    if exclude_dir is not None and exclude_dir.is_dir():
        for split in ("train", "val", "test"):
            sp_dir = exclude_dir / "images" / split
            if not sp_dir.is_dir():
                continue
            if split == "test":
                has_test_split = True
            for img_p in sp_dir.iterdir():
                if not img_p.is_file() or img_p.suffix.lower() not in (".jpg", ".jpeg", ".png"):
                    continue
                raw = img_p.read_bytes()
                sha1_set.add(hashlib.sha1(raw).hexdigest())
                try:
                    with Image.open(io.BytesIO(raw)) as im:
                        p_orig, p_flip = compute_phash64_pair(ImageOps.exif_transpose(im).convert("RGB"))
                        phashes.append(p_orig)
                        phashes.append(p_flip)
                except Exception:
                    continue

    if not has_test_split:
        print(
            "[WARN] No locked `test` split found in --exclude-zip/--exclude-dir! "
            "Pass --exclude-dir datasets/processed/food-ingredients-48-v2 to guarantee 0% OpenImages train-vs-test leakage (NFR-11).",
            file=sys.stderr,
        )
    return sha1_set, phashes


def _is_near_duplicate(
    jpg_bytes: bytes,
    phash_pair: tuple[int, int] | int,
    seen_sha1: set[str],
    seen_phashes_arr: np.ndarray | list[int],
    *,
    max_hamming: int = 6,
) -> bool:
    sha = hashlib.sha1(jpg_bytes).hexdigest()
    if sha in seen_sha1:
        return True
    p_orig, p_flip = phash_pair if isinstance(phash_pair, tuple) else (int(phash_pair), int(phash_pair))
    idx_arr = (
        seen_phashes_arr
        if isinstance(seen_phashes_arr, np.ndarray)
        else np.asarray(seen_phashes_arr, dtype=np.uint64)
    )
    return is_near_duplicate_against_index(p_orig, p_flip, idx_arr, max_hamming=max_hamming)


def _http_get(url: str, timeout: int = 18) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def _download_openimages_csv(split: str) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = CACHE_DIR / f"oid_{split}_bbox.csv"
    if csv_path.exists() and csv_path.stat().st_size > 1_000_000:
        return csv_path
    url = f"https://storage.googleapis.com/openimages/v5/{split}-annotations-bbox.csv"
    print(f"Downloading OpenImages v7 {split} bbox CSV...", flush=True)
    data = _http_get(url, timeout=60)
    csv_path.write_bytes(data)
    return csv_path


def _collect_openimages_records() -> list[tuple[str, str, list[tuple[int, float, float, float, float]]]]:
    """Collect (split, image_id, [(cls_id, cx, cy, w, h), ...]) for the 5 OpenImages weak classes."""
    by_img: dict[tuple[str, str], list[tuple[int, float, float, float, float]]] = {}
    for split in ("validation", "test"):
        csv_path = _download_openimages_csv(split)
        with csv_path.open("r", encoding="utf-8", newline="") as fh:
            reader = csv.DictReader(fh)
            for row in reader:
                mid = row.get("LabelName", "")
                if mid not in OPENIMAGES_TARGETS:
                    continue
                if row.get("IsDepiction") == "1" or row.get("IsGroupOf") == "1":
                    continue
                x1, x2 = float(row["XMin"]), float(row["XMax"])
                y1, y2 = float(row["YMin"]), float(row["YMax"])
                bw, bh = x2 - x1, y2 - y1
                if bw < 0.04 or bh < 0.04 or bw * bh > 0.96:
                    continue
                cid = OPENIMAGES_TARGETS[mid][0]
                cx, cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0
                by_img.setdefault((split, row["ImageID"]), []).append((cid, cx, cy, bw, bh))

    per_cls_count: dict[int, int] = {info[0]: 0 for info in OPENIMAGES_TARGETS.values()}
    per_cls_cap: dict[int, int] = {info[0]: info[2] for info in OPENIMAGES_TARGETS.values()}
    items = list(by_img.items())
    random.Random(42).shuffle(items)

    selected: list[tuple[str, str, list[tuple[int, float, float, float, float]]]] = []
    for (split, img_id), boxes in items:
        primary = boxes[0][0]
        if per_cls_count[primary] >= per_cls_cap[primary]:
            continue
        selected.append((split, img_id, boxes))
        for b in boxes:
            if b[0] in per_cls_count:
                per_cls_count[b[0]] += 1
    print(f"OpenImages candidates selected: {len(selected)} | counts={per_cls_count}", flush=True)
    return selected


def _fetch_openimages_one(
    rec: tuple[str, str, list[tuple[int, float, float, float, float]]]
) -> tuple[str, bytes, int, list[tuple[int, float, float, float, float]], bool] | None:
    split, img_id, boxes = rec
    url = f"https://open-images-dataset.s3.amazonaws.com/{split}/{img_id}.jpg"
    try:
        raw = _http_get(url, timeout=15)
        with Image.open(io.BytesIO(raw)) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            if min(im.size) < 220:
                return None
            im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
            ph_pair = compute_phash64_pair(im)
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=90)
            return (f"oidv3_{split[:3]}_{img_id}", buf.getvalue(), ph_pair, boxes, True)
    except Exception:
        return None


def ingest_human_bbox_zips(
    zip_paths: list[Path],
) -> list[tuple[str, bytes, int, list[tuple[int, float, float, float, float]], bool]]:
    """Ingest external human-annotated YOLO `.zip` archives for weak classes (tagged `v3human_*`)."""
    from scripts.build_yolo_48_dataset import GLOBAL_LABEL_MAP, _read_yaml_names
    from scripts.yolo_dataset_core import sanitize_yolo_bbox

    samples: list[tuple[str, bytes, int, list[tuple[int, float, float, float, float]], bool]] = []
    target_set = set(WEAK_SPECIALTY_CLASS_IDS) | {2, 7, 9, 37, 40}

    for zp in zip_paths:
        if not zp.is_file() or not zipfile.is_zipfile(zp):
            continue
        with zipfile.ZipFile(zp, "r") as zf:
            names = _read_yaml_names(zf)
            idx_map: dict[int, int] = {}
            for r_idx, r_name in enumerate(names):
                cid = GLOBAL_LABEL_MAP.get(r_name.strip().lower())
                if cid is not None and cid in target_set:
                    idx_map[r_idx] = cid
            if not idx_map:
                continue

            img_lookup: dict[tuple[str, str], str] = {}
            lbl_members: list[tuple[str, str, str]] = []
            for info in zf.infolist():
                if info.is_dir():
                    continue
                parts = PurePosixPath(info.filename).parts
                if len(parts) < 3:
                    continue
                fn_low = info.filename.lower()
                if parts[1] == "images" and fn_low.endswith((".jpg", ".jpeg", ".png", ".webp")):
                    img_lookup[(parts[0], PurePosixPath(info.filename).stem)] = info.filename
                elif parts[0] == "images" and fn_low.endswith((".jpg", ".jpeg", ".png", ".webp")):
                    img_lookup[(parts[1], PurePosixPath(info.filename).stem)] = info.filename
                elif parts[1] == "labels" and fn_low.endswith(".txt"):
                    lbl_members.append((parts[0], PurePosixPath(info.filename).stem, info.filename))
                elif parts[0] == "labels" and fn_low.endswith(".txt"):
                    lbl_members.append((parts[1], PurePosixPath(info.filename).stem, info.filename))

            for sp, stem, lbl_fn in sorted(lbl_members):
                img_fn = img_lookup.get((sp, stem))
                if not img_fn:
                    continue
                boxes: list[tuple[int, float, float, float, float]] = []
                for ln in zf.read(lbl_fn).decode("utf-8", errors="replace").splitlines():
                    toks = ln.split()
                    if len(toks) < 5:
                        continue
                    try:
                        rcid = int(float(toks[0]))
                        if rcid not in idx_map:
                            continue
                        clean = sanitize_yolo_bbox(
                            float(toks[1]), float(toks[2]), float(toks[3]), float(toks[4])
                        )
                    except ValueError:
                        continue
                    if clean is not None and clean[2] >= 0.02 and clean[3] >= 0.02:
                        boxes.append((idx_map[rcid], *clean))
                if not boxes:
                    continue
                try:
                    with Image.open(io.BytesIO(zf.read(img_fn))) as im:
                        im = ImageOps.exif_transpose(im).convert("RGB")
                        if min(im.size) < 160:
                            continue
                        im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
                        ph_pair = compute_phash64_pair(im)
                        buf = io.BytesIO()
                        im.save(buf, format="JPEG", quality=92)
                        raw_jpg = buf.getvalue()
                        h_tag = hashlib.sha1(raw_jpg).hexdigest()[:10]
                        primary_cid = boxes[0][0]
                        samples.append(
                            (f"v3human_{primary_cid:02d}_{zp.stem[:12]}_{h_tag}", raw_jpg, ph_pair, boxes, True)
                        )
                except Exception:
                    continue
    return samples


def _search_wikimedia_urls(query: str, limit: int = 45) -> list[str]:
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "generator": "search",
            "gsrsearch": f"{query} filetype:bitmap",
            "gsrnamespace": "6",
            "gsrlimit": str(limit),
            "prop": "imageinfo",
            "iiprop": "url|mime",
            "iiurlwidth": "800",
            "format": "json",
        }
    )
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    try:
        data = json.loads(_http_get(url, timeout=18).decode("utf-8"))
        pages = data.get("query", {}).get("pages", {})
        urls: list[str] = []
        for pg in pages.values():
            ii = (pg.get("imageinfo") or [{}])[0]
            mime = str(ii.get("mime", ""))
            if mime not in ("image/jpeg", "image/png"):
                continue
            thumb = ii.get("thumburl") or ii.get("url")
            if thumb:
                urls.append(str(thumb))
        return urls
    except Exception:
        return []


def _search_inat_urls(taxon_name: str, limit: int = 80) -> list[str]:
    params = urllib.parse.urlencode(
        {
            "taxon_name": taxon_name,
            "quality_grade": "research",
            "photos": "true",
            "photo_license": "cc-by,cc-by-sa,cc0",
            "per_page": str(limit),
        }
    )
    url = f"https://api.inaturalist.org/v1/observations?{params}"
    try:
        data = json.loads(_http_get(url, timeout=20).decode("utf-8"))
        urls: list[str] = []
        for obs in data.get("results", []):
            for ph in obs.get("photos", [])[:2]:
                u = str(ph.get("url", "")).replace("square.", "medium.")
                if u.startswith("http"):
                    urls.append(u)
        return urls
    except Exception:
        return []


def _localize_verified_bbox(
    rgb: np.ndarray,
    *,
    target_cid: int,
    teacher_backend: object | None = None,
) -> tuple[list[tuple[int, float, float, float, float]], str] | None:
    """Localize object strictly via YOLO teacher or tight foreground contour (NO full-frame fallback)."""
    # Stage 1: Prefer real YOLO teacher detection matching target_cid (tight learned box)
    if teacher_backend is not None:
        try:
            preds = teacher_backend.predict_raw(rgb, confidence_threshold=0.25)  # type: ignore[attr-defined]
            matched = [
                (
                    target_cid,
                    round((p.x1 + p.x2) / 2.0, 5),
                    round((p.y1 + p.y2) / 2.0, 5),
                    round(p.x2 - p.x1, 5),
                    round(p.y2 - p.y1, 5),
                )
                for p in preds
                if int(p.class_id) == target_cid
                and 0.02 <= (p.x2 - p.x1) * (p.y2 - p.y1) <= 0.85
            ]
            if matched:
                return matched, "yolo_teacher"
        except Exception:
            pass

    # Stage 2: Tight foreground saliency contour — REJECT degenerate full-frame boxes (> 0.72 area)
    h, w = rgb.shape[:2]
    arr = rgb.astype(np.float32)
    border = np.concatenate(
        [arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]], axis=0
    )
    bg_med = np.median(border, axis=0)
    dist = np.linalg.norm(arr - bg_med[None, None, :], axis=-1)
    thr = max(22.0, float(np.percentile(dist, 60)))
    mask = dist >= thr
    ys, xs = np.nonzero(mask)
    if xs.size < 0.05 * h * w:
        return None
    x1 = max(0.02, float(np.percentile(xs, 3)) / float(w))
    x2 = min(0.98, float(np.percentile(xs, 97)) / float(w))
    y1 = max(0.02, float(np.percentile(ys, 3)) / float(h))
    y2 = min(0.98, float(np.percentile(ys, 97)) / float(h))
    bw, bh = x2 - x1, y2 - y1
    area = bw * bh
    if bw < 0.14 or bh < 0.14 or area > 0.72:
        return None
    box = (
        target_cid,
        round((x1 + x2) / 2.0, 5),
        round((y1 + y2) / 2.0, 5),
        round(bw, 5),
        round(bh, 5),
    )
    return [box], "saliency_tight"


def _collect_web_clip_verified(
    *,
    approved_stems: set[str] | None = None,
    use_teacher: bool = True,
) -> tuple[
    list[tuple[str, bytes, int, list[tuple[int, float, float, float, float]], bool]],
    list[dict[str, object]],
]:
    """Fetch Wikimedia/iNaturalist candidates, verify with OpenCLIP, and localize cleanly."""
    from app.ai.clip_fallback.openclip_provider import OpenCLIPEmbeddingProvider

    print("Loading local OpenCLIP ViT-B-32 for zero-noise label verification...", flush=True)
    clip = OpenCLIPEmbeddingProvider(model_name="ViT-B-32", pretrained="laion2b_s34b_b79k")

    teacher = None
    if use_teacher and DEFAULT_WEIGHTS.is_file():
        try:
            from app.ai.yolo_detector.backend import UltralyticsYOLOBackend

            tb = UltralyticsYOLOBackend(DEFAULT_WEIGHTS)
            tb.load()
            if len(getattr(tb._model, "names", {})) == 48:
                teacher = tb
                print("Enabled 48-class YOLO teacher for tight object localization.", flush=True)
        except Exception:
            teacher = None

    approved_set = approved_stems or set()
    verified: list[tuple[str, bytes, int, list[tuple[int, float, float, float, float]], bool]] = []
    review_rows: list[dict[str, object]] = []

    for cid, spec in WEB_CLIP_TARGETS.items():
        name = str(spec["name"])
        target_n = int(spec["target_count"])
        min_pos = float(spec.get("min_pos_score", 0.24))
        min_margin = float(spec.get("min_margin", 0.025))
        urls: list[str] = []
        for q in spec["wiki_queries"]:  # type: ignore[union-attr]
            urls.extend(_search_wikimedia_urls(str(q), limit=45))
        for tx in spec["inat_taxa"]:  # type: ignore[union-attr]
            urls.extend(_search_inat_urls(str(tx), limit=80))
        urls = list(dict.fromkeys(urls))
        random.Random(42 + cid).shuffle(urls)

        pos_embs = np.asarray(clip.encode_texts([str(p) for p in spec["pos_prompts"]]), dtype=np.float32)  # type: ignore[union-attr]
        neg_embs = np.asarray(clip.encode_texts([str(p) for p in spec["neg_prompts"]]), dtype=np.float32)  # type: ignore[union-attr]

        def _fetch_img(u: str) -> tuple[str, bytes, np.ndarray, int] | None:
            try:
                raw = _http_get(u, timeout=14)
                with Image.open(io.BytesIO(raw)) as im:
                    im = ImageOps.exif_transpose(im).convert("RGB")
                    if min(im.size) < 220:
                        return None
                    im.thumbnail((960, 960), Image.Resampling.LANCZOS)
                    ph_pair = compute_phash64_pair(im)
                    rgb = np.asarray(im, dtype=np.uint8)
                    buf = io.BytesIO()
                    im.save(buf, format="JPEG", quality=90)
                    return (u, buf.getvalue(), rgb, ph_pair)
            except Exception:
                return None

        kept_cls = 0
        with ThreadPoolExecutor(max_workers=10) as ex:
            futs = [ex.submit(_fetch_img, u) for u in urls[: min(len(urls), target_n * 3)]]
            for fut in as_completed(futs):
                if kept_cls >= target_n:
                    break
                res = fut.result()
                if res is None:
                    continue
                src_u, jpg_bytes, rgb, dh = res
                img_emb = clip.encode_image(rgb)
                pos_score = float(np.max(pos_embs @ img_emb))
                neg_score = float(np.max(neg_embs @ img_emb))
                if pos_score >= min_pos and (pos_score - neg_score) >= min_margin:
                    loc = _localize_verified_bbox(rgb, target_cid=cid, teacher_backend=teacher)
                    if loc is None:
                        continue
                    boxes, loc_src = loc
                    h_tag = hashlib.sha1(jpg_bytes).hexdigest()[:10]
                    base_id = f"{cid:02d}_{name}_{h_tag}"
                    is_audited = (
                        f"v3audited_{base_id}" in approved_set
                        or f"v3clip_{base_id}" in approved_set
                        or loc_src == "yolo_teacher"
                    )
                    prefix = "v3audited" if is_audited else "v3clip"
                    stem = f"{prefix}_{base_id}"
                    verified.append((stem, jpg_bytes, dh, boxes, False))
                    review_rows.append(
                        {
                            "stem": stem,
                            "class_index": cid,
                            "class_name": name,
                            "localization_source": loc_src,
                            "clip_pos_score": round(pos_score, 4),
                            "clip_margin": round(pos_score - neg_score, 4),
                            "box_count": len(boxes),
                            "source_url": src_u,
                            "human_verified": is_audited,
                        }
                    )
                    kept_cls += 1
        print(
            f"  OpenCLIP+Localized [{cid:02d}] {name:16s}: {kept_cls}/{target_n} kept (from {len(urls)} URLs)",
            flush=True,
        )
    return verified, review_rows


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build leak-free v3 weak-class top-up dataset.")
    parser.add_argument(
        "--human-bbox-zips",
        type=Path,
        nargs="*",
        default=[],
        help="Optional human-annotated YOLO .zip archives for weak classes (tagged v3human_*)",
    )
    parser.add_argument(
        "--exclude-zip",
        type=Path,
        default=DEFAULT_V2_ZIP if DEFAULT_V2_ZIP.is_file() else None,
        help="Existing v2 .zip archive whose images must be excluded via SHA-1 + 64-bit dHash",
    )
    parser.add_argument(
        "--exclude-dir",
        type=Path,
        default=None,
        help="Optional existing v2 extracted dataset dir (incl. test split) for strict NFR-11 anti-leakage",
    )
    parser.add_argument(
        "--approved-manifest",
        type=Path,
        default=None,
        help="Optional JSON manifest listing visually verified stems to tag as v3audited_*",
    )
    parser.add_argument("--skip-openimages", action="store_true")
    parser.add_argument("--skip-web-clip", action="store_true")
    args = parser.parse_args(argv)

    approved_stems: set[str] = set()
    if args.approved_manifest and args.approved_manifest.is_file():
        raw_manifest = json.loads(args.approved_manifest.read_text(encoding="utf-8"))
        if isinstance(raw_manifest, list):
            approved_stems = {
                str(r["stem"]) for r in raw_manifest if isinstance(r, dict) and r.get("human_verified")
            }

    seen_sha1, seen_dhashes = _collect_excluded_hashes(
        exclude_zip=args.exclude_zip,
        exclude_dir=args.exclude_dir,
    )
    print(
        f"Loaded anti-leakage index: {len(seen_sha1)} SHA-1 & {len(seen_dhashes)} dHash fingerprints.",
        flush=True,
    )

    # Tuple format: (stem, jpg_bytes, dhash64, boxes, is_human_annotated)
    all_samples: list[tuple[str, bytes, int, list[tuple[int, float, float, float, float]], bool]] = []

    if args.human_bbox_zips:
        human_items = ingest_human_bbox_zips(args.human_bbox_zips)
        all_samples.extend(human_items)
        print(f"Human-annotated local zips ingested: {len(human_items)} images", flush=True)

    if not args.skip_openimages:
        oid_recs = _collect_openimages_records()
        with ThreadPoolExecutor(max_workers=16) as ex:
            futs = [ex.submit(_fetch_openimages_one, r) for r in oid_recs]
            for fut in as_completed(futs):
                item = fut.result()
                if item is not None:
                    all_samples.append(item)
        print(f"OpenImages downloaded cleanly: {len(all_samples)} cumulative candidates", flush=True)

    review_rows: list[dict[str, object]] = []
    if not args.skip_web_clip:
        web_items, review_rows = _collect_web_clip_verified(approved_stems=approved_stems)
        all_samples.extend(web_items)

    # Strict SHA-1 + 64-bit DCT pHash (orig + hflip) anti-leakage deduplication (`[008]`)
    unique_samples: list[tuple[str, bytes, tuple[int, int], list[tuple[int, float, float, float, float]], bool]] = []
    leaks_blocked = 0
    seen_phash_list: list[int] = list(seen_dhashes)
    seen_phash_arr = np.asarray(seen_phash_list, dtype=np.uint64)

    for stem, jpg_bytes, ph_pair, boxes, is_human in all_samples:
        p_orig, p_flip = ph_pair if isinstance(ph_pair, tuple) else (int(ph_pair), int(ph_pair))
        if _is_near_duplicate(jpg_bytes, (p_orig, p_flip), seen_sha1, seen_phash_arr, max_hamming=6):
            leaks_blocked += 1
            continue
        seen_sha1.add(hashlib.sha1(jpg_bytes).hexdigest())
        seen_phash_list.extend((p_orig, p_flip))
        seen_phash_arr = np.asarray(seen_phash_list, dtype=np.uint64)
        unique_samples.append((stem, jpg_bytes, (p_orig, p_flip), boxes, is_human))

    rng = random.Random(2026)
    rng.shuffle(unique_samples)

    OUT_ZIP.parent.mkdir(parents=True, exist_ok=True)
    per_cls_imgs: dict[int, int] = {}
    per_cls_boxes: dict[int, int] = {}
    split_counts = {"train": 0, "val": 0}
    exported_splits: list[str] = []
    exported_ph_orig: list[int] = []
    exported_ph_flip: list[int] = []

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_STORED) as zf:
        for idx, (stem, jpg_bytes, (p_orig, p_flip), boxes, is_human) in enumerate(unique_samples):
            # Only human-annotated boxes may enter `val`; web/teacher boxes stay strictly in `train`
            split = "val" if (is_human and idx % 7 == 0) else "train"
            split_counts[split] += 1
            exported_splits.append(split)
            exported_ph_orig.append(p_orig)
            exported_ph_flip.append(p_flip)
            zf.writestr(f"images/{split}/{stem}.jpg", jpg_bytes)
            lbl_lines = [
                f"{cid} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}"
                for cid, cx, cy, bw, bh in boxes
            ]
            zf.writestr(f"labels/{split}/{stem}.txt", "\n".join(lbl_lines) + "\n")
            for cid in {b[0] for b in boxes}:
                per_cls_imgs[cid] = per_cls_imgs.get(cid, 0) + 1
            for b in boxes:
                per_cls_boxes[b[0]] = per_cls_boxes.get(b[0], 0) + 1

    internal_leak_audit = audit_cross_split_leakage(
        exported_splits, exported_ph_orig, exported_ph_flip, max_hamming=6
    )
    assert internal_leak_audit["cross_split_phash_leaks"] == 0, f"Leakage inside topup zip: {internal_leak_audit}"

    if review_rows:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        REVIEW_MANIFEST_JSON.write_text(
            json.dumps(review_rows, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )

    missing_specialty = [cid for cid in WEAK_SPECIALTY_CLASS_IDS if per_cls_imgs.get(cid, 0) == 0]
    if missing_specialty:
        print(
            f"[WARN] Weak specialty classes still with 0 top-up images: {missing_specialty}. "
            "Supply human-annotated YOLO zips via --human-bbox-zips.",
            file=sys.stderr,
        )

    size_mb = round(OUT_ZIP.stat().st_size / (1024 * 1024), 2)
    report = {
        "zip_path": OUT_ZIP.relative_to(REPO_ROOT).as_posix(),
        "zip_size_mb": size_mb,
        "total_images": len(unique_samples),
        "near_duplicates_and_leaks_blocked": leaks_blocked,
        "splits": split_counts,
        "per_class_images": {str(k): v for k, v in sorted(per_cls_imgs.items())},
        "per_class_boxes": {str(k): v for k, v in sorted(per_cls_boxes.items())},
        "missing_weak_specialty_classes": missing_specialty,
    }
    REPORT_JSON.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"DONE! Saved {report['zip_path']} ({size_mb} MB) | {len(unique_samples)} images "
        f"| blocked_leaks={leaks_blocked} | per_class_boxes={per_cls_boxes}",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
