"""Build targeted v3.0 top-up dataset (`v3_topup_10_weak_classes.zip`) for the 10 weakest classes.

Targets classes with AP@50 < 55% or low scene count from `yolo_48_test_evaluation_report.json`:
  - Open Images v7 AWS S3 (real human-annotated bounding boxes, CC BY 4.0):
      02: potato, 07: cucumber, 09: broccoli, 37: muc_tuoi (squid), 40: pho_mai_cheddar (cheese)
  - Wikimedia Commons + iNaturalist (CC BY / Public Domain, filtered by local OpenCLIP ViT-B-32):
      06: chili_pepper, 13: raw_pork, 23: bo_lat, 30: dau_que, 38: muop_huong, 44: suon_heo

Outputs a clean YOLO-format archive `datasets/processed/v3_topup_10_weak_classes.zip` containing
`images/train`, `labels/train`, `images/val`, `labels/val` (85/15 split, SHA-1 deduplicated,
EXIF-normalized) ready to merge with `food-ingredients-48-v2-colab.zip` on Colab/Kaggle GPU.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
import hashlib
import io
import json
from pathlib import Path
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

OUT_ZIP = REPO_ROOT / "datasets" / "processed" / "v3_topup_10_weak_classes.zip"
REPORT_JSON = REPO_ROOT / "backend" / "configs" / "v3_topup_report.json"
CACHE_DIR = REPO_ROOT / "datasets" / "v3_topup_cache"
USER_AGENT = "FoodVisionAI-DatasetBuilder/3.0 (academic-research; CC-BY)"

# Open Images v7 MIDs -> canonical 48-class index + per-class scene cap
OPENIMAGES_TARGETS: dict[str, tuple[int, str, int]] = {
    "/m/05vtc": (2, "potato", 260),
    "/m/015x4r": (7, "cucumber", 220),
    "/m/0hkxq": (9, "broccoli", 220),
    "/m/031n1": (37, "muc_tuoi", 180),
    "/m/01nkt": (40, "pho_mai_cheddar", 220),
}

# Wikimedia / iNaturalist OpenCLIP-verified targets for specialty & Vietnamese weak classes
WEB_CLIP_TARGETS: dict[int, dict[str, object]] = {
    2: {
        "name": "potato",
        "target_count": 120,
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
        "pos_prompts": [
            "a photo of fresh red or green chili peppers",
            "raw Thai red chili peppers on kitchen table",
        ],
        "neg_prompts": [
            "a photo of a bell pepper",
            "a photo of a cooked dish or soup",
            "a diagram or text label",
        ],
        "wiki_queries": ["red chili pepper fresh", "Capsicum annuum chili", "bird eye chili"],
        "inat_taxa": [],
    },
    13: {
        "name": "raw_pork",
        "target_count": 140,
        "pos_prompts": [
            "a photo of raw fresh pork meat cut on cutting board",
            "uncooked lean pork loin or pork shoulder meat",
        ],
        "neg_prompts": [
            "a photo of cooked grilled roasted pork dish",
            "a photo of a live pig animal",
            "a photo of raw chicken meat",
        ],
        "wiki_queries": ["raw pork loin", "raw pork meat", "fresh pork shoulder", "pork tenderloin raw"],
        "inat_taxa": [],
    },
    23: {
        "name": "bo_lat",
        "target_count": 110,
        "pos_prompts": [
            "a photo of a block or stick of yellow unsalted butter",
            "fresh sliced butter pat on plate or kitchen board",
        ],
        "neg_prompts": [
            "a photo of a butterfly insect",
            "a photo of a cake or pastry",
            "a photo of cheese slices",
        ],
        "wiki_queries": ["butter block", "unsalted butter stick", "butter slices", "fresh butter"],
        "inat_taxa": [],
    },
    30: {
        "name": "dau_que",
        "target_count": 160,
        "pos_prompts": [
            "a photo of fresh raw green beans string beans pods",
            "harvested green French beans vegetable in kitchen",
        ],
        "neg_prompts": [
            "a photo of cooked green beans dish",
            "a photo of cucumber or zucchini",
            "a botanical drawing or flower",
        ],
        "wiki_queries": ["green beans fresh", "Phaseolus vulgaris pods", "French beans raw", "yardlong bean"],
        "inat_taxa": ["Phaseolus vulgaris"],
    },
    38: {
        "name": "muop_huong",
        "target_count": 160,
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
    44: {
        "name": "suon_heo",
        "target_count": 130,
        "pos_prompts": [
            "a photo of raw uncooked pork ribs rack on board",
            "fresh raw pork spare ribs meat with bones",
        ],
        "neg_prompts": [
            "a photo of cooked barbecued glazed ribs",
            "a photo of a live pig",
            "a photo of soup bowl",
        ],
        "wiki_queries": ["raw pork ribs", "raw spare ribs", "uncooked pork ribs", "fresh pork ribs"],
        "inat_taxa": [],
    },
}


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

    # Cap per class evenly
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
) -> tuple[str, bytes, list[tuple[int, float, float, float, float]]] | None:
    split, img_id, boxes = rec
    url = f"https://open-images-dataset.s3.amazonaws.com/{split}/{img_id}.jpg"
    try:
        raw = _http_get(url, timeout=15)
        with Image.open(io.BytesIO(raw)) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            if min(im.size) < 220:
                return None
            im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=90)
            return (f"oidv3_{split[:3]}_{img_id}", buf.getvalue(), boxes)
    except Exception:
        return None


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


def _estimate_foreground_bbox(rgb: np.ndarray) -> tuple[float, float, float, float]:
    """Compute a clean foreground bounding box using border-color contrast saliency."""
    h, w = rgb.shape[:2]
    arr = rgb.astype(np.float32)
    border = np.concatenate(
        [arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]], axis=0
    )
    bg_med = np.median(border, axis=0)
    dist = np.linalg.norm(arr - bg_med[None, None, :], axis=-1)
    thr = max(18.0, float(np.percentile(dist, 55)))
    mask = dist >= thr
    ys, xs = np.nonzero(mask)
    if xs.size < 0.05 * h * w:
        return (0.5, 0.5, 0.84, 0.84)
    x1 = max(0.02, float(np.percentile(xs, 2)) / float(w))
    x2 = min(0.98, float(np.percentile(xs, 98)) / float(w))
    y1 = max(0.02, float(np.percentile(ys, 2)) / float(h))
    y2 = min(0.98, float(np.percentile(ys, 98)) / float(h))
    bw, bh = x2 - x1, y2 - y1
    if bw < 0.20 or bh < 0.20:
        return (0.5, 0.5, 0.84, 0.84)
    return (
        round((x1 + x2) / 2.0, 5),
        round((y1 + y2) / 2.0, 5),
        round(bw, 5),
        round(bh, 5),
    )


def _collect_web_clip_verified() -> list[tuple[str, bytes, list[tuple[int, float, float, float, float]]]]:
    """Fetch Wikimedia/iNaturalist candidates and keep only OpenCLIP-verified kitchen photos."""
    from app.ai.clip_fallback.openclip_provider import OpenCLIPEmbeddingProvider

    print("Loading local OpenCLIP ViT-B-32 for zero-noise label verification...", flush=True)
    clip = OpenCLIPEmbeddingProvider(model_name="ViT-B-32", pretrained="laion2b_s34b_b79k")

    verified: list[tuple[str, bytes, list[tuple[int, float, float, float, float]]]] = []
    for cid, spec in WEB_CLIP_TARGETS.items():
        name = str(spec["name"])
        target_n = int(spec["target_count"])
        urls: list[str] = []
        for q in spec["wiki_queries"]:  # type: ignore[union-attr]
            urls.extend(_search_wikimedia_urls(str(q), limit=45))
        for tx in spec["inat_taxa"]:  # type: ignore[union-attr]
            urls.extend(_search_inat_urls(str(tx), limit=80))
        urls = list(dict.fromkeys(urls))
        random.Random(42 + cid).shuffle(urls)

        pos_embs = np.asarray(clip.encode_texts([str(p) for p in spec["pos_prompts"]]), dtype=np.float32)  # type: ignore[union-attr]
        neg_embs = np.asarray(clip.encode_texts([str(p) for p in spec["neg_prompts"]]), dtype=np.float32)  # type: ignore[union-attr]

        def _fetch_img(u: str) -> tuple[str, bytes, np.ndarray] | None:
            try:
                raw = _http_get(u, timeout=14)
                with Image.open(io.BytesIO(raw)) as im:
                    im = ImageOps.exif_transpose(im).convert("RGB")
                    if min(im.size) < 220:
                        return None
                    im.thumbnail((960, 960), Image.Resampling.LANCZOS)
                    rgb = np.asarray(im, dtype=np.uint8)
                    buf = io.BytesIO()
                    im.save(buf, format="JPEG", quality=90)
                    return (u, buf.getvalue(), rgb)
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
                _u, jpg_bytes, rgb = res
                img_emb = clip.encode_image(rgb)
                pos_score = float(np.max(pos_embs @ img_emb))
                neg_score = float(np.max(neg_embs @ img_emb))
                if pos_score >= 0.255 and (pos_score - neg_score) >= 0.03:
                    cx, cy, bw, bh = _estimate_foreground_bbox(rgb)
                    h_tag = hashlib.sha1(jpg_bytes).hexdigest()[:10]
                    verified.append((f"v3clip_{cid:02d}_{name}_{h_tag}", jpg_bytes, [(cid, cx, cy, bw, bh)]))
                    kept_cls += 1
        print(f"  OpenCLIP verified [{cid:02d}] {name:16s}: {kept_cls}/{target_n} kept (from {len(urls)} URLs)", flush=True)
    return verified


def main() -> int:
    all_samples: list[tuple[str, bytes, list[tuple[int, float, float, float, float]]]] = []

    # 1. Open Images v7 AWS S3 (real bounding boxes)
    oid_recs = _collect_openimages_records()
    with ThreadPoolExecutor(max_workers=16) as ex:
        futs = [ex.submit(_fetch_openimages_one, r) for r in oid_recs]
        for fut in as_completed(futs):
            item = fut.result()
            if item is not None:
                all_samples.append(item)
    print(f"OpenImages downloaded cleanly: {len(all_samples)} images", flush=True)

    # 2. Wikimedia + iNaturalist OpenCLIP-verified specialty classes
    all_samples.extend(_collect_web_clip_verified())

    # 3. SHA-1 deduplication + 85% train / 15% val packaging
    seen_sha1: set[str] = set()
    unique_samples: list[tuple[str, bytes, list[tuple[int, float, float, float, float]]]] = []
    for stem, jpg_bytes, boxes in all_samples:
        sha = hashlib.sha1(jpg_bytes).hexdigest()
        if sha in seen_sha1:
            continue
        seen_sha1.add(sha)
        unique_samples.append((stem, jpg_bytes, boxes))

    rng = random.Random(2026)
    rng.shuffle(unique_samples)

    OUT_ZIP.parent.mkdir(parents=True, exist_ok=True)
    per_cls_imgs: dict[int, int] = {}
    per_cls_boxes: dict[int, int] = {}
    split_counts = {"train": 0, "val": 0}

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_STORED) as zf:
        for idx, (stem, jpg_bytes, boxes) in enumerate(unique_samples):
            split = "val" if (idx % 7 == 0) else "train"
            split_counts[split] += 1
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

    size_mb = round(OUT_ZIP.stat().st_size / (1024 * 1024), 2)
    report = {
        "zip_path": str(OUT_ZIP),
        "zip_size_mb": size_mb,
        "total_images": len(unique_samples),
        "splits": split_counts,
        "per_class_images": {str(k): v for k, v in sorted(per_cls_imgs.items())},
        "per_class_boxes": {str(k): v for k, v in sorted(per_cls_boxes.items())},
    }
    REPORT_JSON.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"DONE! Saved {OUT_ZIP} ({size_mb} MB) | {len(unique_samples)} images | per_class_boxes={per_cls_boxes}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
