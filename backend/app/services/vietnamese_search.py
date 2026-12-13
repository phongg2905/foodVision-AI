"""Component 13 (TP 13): Vietnamese String Normalization & Trigram Search.

Implements:
1. norm_vi(s): casefold, đ/Đ -> d, Unicode NFD decomposition stripping Mn combining marks,
   and whitespace normalization (matching public.norm_vi(text) in PostgreSQL).
2. trigram_similarity(a, b): PostgreSQL pg_trgm-compatible 3-gram Jaccard similarity.
3. 4-tier search ranking (docs/02-architecture/database-design.md Section 3.2):
   - Tier 1: Exact match on slug, name_vi, or accented alias.
   - Tier 2: Exact match on normalized string (norm_vi(name_vi) == norm_vi(q) or normalized_alias == norm_vi(q)).
   - Tier 3: Substring or pg_trgm similarity >= threshold.
   - Tier 4: Candidate list for explicit user disambiguation (never auto-maps ambiguous queries silently).
"""

from __future__ import annotations

import re
import unicodedata
from typing import TypeVar

T = TypeVar("T")

_WHITESPACE_RE = re.compile(r"\s+")
_WORD_BOUNDARY_RE = re.compile(r"[a-z0-9]+")
_TELEX_DOUBLE_VOWEL_RE = re.compile(r"([aeiouy])\1+")
_TELEX_W_MODIFIER_RE = re.compile(r"([aou])w")
_TELEX_TRAILING_TONE_RE = re.compile(r"^([a-z]*[aeiouy](?:ng|nh|ch|[mnptc])?)[sfrxj]$")


def norm_vi(text: str) -> str:
    """Normalize Vietnamese text: lowercase, đ->d, strip NFD combining marks, collapse spaces."""
    if not text:
        return ""
    lowered = text.casefold().replace("đ", "d").replace("Đ", "d")
    decomposed = unicodedata.normalize("NFD", lowered)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    normalized = unicodedata.normalize("NFC", stripped)
    return _WHITESPACE_RE.sub(" ", normalized).strip()


# THUẬT TOÁN: Chuẩn hóa Lỗi Gõ Telex Phổ biến trong Truy vấn Tiếng Việt (`TP 13`)
# Cơ chế: Chuyển `dd -> d` ở đầu từ (vd: `ddau phu` -> `dau phu`, `cua ddong` -> `cua dong`)
#         và khử lặp nguyên âm/dấu gõ thừa cuối từ (vd: `ca chuaa` -> `ca chua`) khi tìm kiếm mờ.
# Độ phức tạp: Time O(L), Space O(L).
def normalize_telex_typos(text: str) -> str:
    """Normalize common Vietnamese Telex typing slips (`dd` -> `d`, `aw/ow/uw`, trailing tone keys `s/f/r/x/j`)."""
    base = norm_vi(text)
    if not base:
        return ""
    tokens: list[str] = []
    for tok in base.split(" "):
        if tok.startswith("dd") and len(tok) >= 3:
            tok = "d" + tok[2:]
        tok = _TELEX_DOUBLE_VOWEL_RE.sub(r"\1", tok)
        tok = _TELEX_W_MODIFIER_RE.sub(r"\1", tok)
        if len(tok) >= 3:
            m_tone = _TELEX_TRAILING_TONE_RE.match(tok)
            if m_tone:
                tok = m_tone.group(1)
        tokens.append(tok)
    return " ".join(tokens)


def _trigrams(normalized_text: str) -> set[str]:
    """Generate PostgreSQL pg_trgm style padded trigrams for each word."""
    if not normalized_text:
        return set()
    grams: set[str] = set()
    for word in _WORD_BOUNDARY_RE.findall(normalized_text):
        padded = f"  {word} "
        for i in range(len(padded) - 2):
            grams.add(padded[i : i + 3])
    return grams


def trigram_similarity(a: str, b: str) -> float:
    """Compute pg_trgm-compatible trigram similarity in [0.0, 1.0]."""
    ta = _trigrams(norm_vi(a))
    tb = _trigrams(norm_vi(b))
    if not ta or not tb:
        return 0.0
    union_len = len(ta | tb)
    if union_len == 0:
        return 0.0
    return len(ta & tb) / union_len


# THUẬT TOÁN: Xếp hạng 4 Tầng Tìm kiếm Tiếng Việt Kèm Bảo vệ Từ Ngắn & Telex (`TP 13`)
# Cơ chế:
#   - Tier 1: Khớp chính xác `slug`, `name_vi` có dấu, hoặc `alias` có dấu.
#   - Tier 2: Khớp chính xác chuỗi chuẩn hóa `norm_vi` (và khử lỗi gõ Telex `dd -> d` khi không trùng trực tiếp).
#   - Tier 3: Khớp tiền tố từ / chuỗi con chuẩn hóa hoặc `trigram_similarity >= eff_threshold`
#             (tự nâng ngưỡng cho từ ngắn <= 3 ký tự như "ot", "sa" để tránh nhiễu trigram).
# Độ phức tạp: Time O(N_items * (1 + |aliases|)), Space O(N_items).
def rank_ingredient_candidates(
    query: str,
    items: list[T],
    threshold: float = 0.30,
) -> list[tuple[T, int, float]]:
    """Rank active ingredients according to the 4-tier priority order in TP 13.

    Returns list of (item, tier, similarity_score) sorted by (tier ASC, -score DESC, slug ASC).
    """
    q_raw = query.strip().casefold()
    q_norm = norm_vi(query)
    if not q_norm:
        return []
    q_telex = normalize_telex_typos(query)
    is_short_query = len(q_norm) <= 3
    eff_threshold = max(threshold, 0.45) if is_short_query else threshold

    results: list[tuple[T, int, float]] = []
    for item in items:
        slug = getattr(item, "slug", "").casefold()
        name_vi = getattr(item, "name_vi", "")
        aliases: list[str] = list(getattr(item, "aliases", []) or [])

        name_norm = norm_vi(name_vi)
        alias_norms = [norm_vi(a) for a in aliases]
        all_norms = [name_norm, *alias_norms]

        sim_scores = [trigram_similarity(q_norm, cand) for cand in all_norms]
        if q_telex and q_telex != q_norm:
            sim_scores.extend(trigram_similarity(q_telex, cand) for cand in all_norms)
        max_sim = max(sim_scores) if sim_scores else 0.0

        # Tier 1: Exact slug, exact accented name_vi, or exact accented alias
        if (
            q_raw == slug
            or q_raw == name_vi.casefold()
            or any(q_raw == a.casefold() for a in aliases)
        ):
            results.append((item, 1, 1.0))
            continue

        # Tier 2: Exact normalized match (e.g., "dau phu" -> "Đậu hũ", "ca chua" -> "Cà chua")
        if q_norm == name_norm or any(q_norm == an for an in alias_norms):
            results.append((item, 2, max(max_sim, 0.99)))
            continue

        # Tier 3: Substring / word-prefix / Telex-normalized match or trigram similarity >= eff_threshold
        telex_exact = bool(q_telex and q_telex != q_norm and any(q_telex == cand for cand in all_norms))
        word_prefix = any(
            any(tok.startswith(q_norm) for tok in cand.split(" "))
            for cand in all_norms
        )
        has_substring = (
            word_prefix
            if is_short_query
            else any(q_norm in cand or (q_telex and q_telex in cand) for cand in all_norms)
        )
        if telex_exact or has_substring or max_sim >= eff_threshold:
            if telex_exact:
                score = max(max_sim, 0.85)
            elif word_prefix:
                score = max(max_sim, 0.65)
            elif has_substring:
                score = max(max_sim, 0.50)
            else:
                score = max_sim
            results.append((item, 3, round(score, 4)))

    results.sort(key=lambda entry: (entry[1], -entry[2], getattr(entry[0], "slug", "")))
    return results

