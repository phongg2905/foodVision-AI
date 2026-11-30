"""Two-Tier Nutrition Policy & Portion Scaling Service (`TP 10`, `TP 11`, `ADR-004`, `MATH-07`, `DEF-09`).

Safety Invariants (`NFR-07`, `BR-03`):
1. NEVER infer grams or kcal from 2D RGB bounding boxes or object counts.
2. Tier 1 (Qualitative tags + source URLs + medical/allergy disclaimer) is always active.
3. Tier 2 (USDA FoodData Central per-100g quantitative estimate) ONLY activates when all required
   ingredients have curated `grams > 0` and verified `ingredient_nutrients` mappings.
"""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Sequence

from app.schemas.recipes import (
    PORTION_SCALING_WARNING_VI,
    RAW_PORTION_NOTE_VI,
    USDANutritionEstimate,
)

_LEADING_QTY_RE = re.compile(r"^\s*(\d+(?:\.\d+)?(?:/\d+)?)\s*(.*)$")


@dataclass(frozen=True)
class IngredientNutrient100g:
    ingredient_id: str
    kcal_100g: float
    protein_100g: float
    fat_100g: float
    carb_100g: float
    source_url: str


@dataclass(frozen=True)
class PortionIngredientInput:
    ingredient_id: str
    is_required: bool
    base_grams: float | None
    name_vi: str | None = None


def scale_portion_grams(base_grams: float, base_servings: int, target_servings: int) -> float:
    """Linear portion scaling: q_new = q_base * (n_new / n_base) (`TP 10`, `MATH-07`)."""
    if base_servings <= 0 or target_servings <= 0:
        raise ValueError("Số khẩu phần (servings) bắt buộc > 0.")
    if base_grams <= 0:
        raise ValueError("Khối lượng nguyên liệu (grams) bắt buộc > 0.")
    return round(float(base_grams) * (float(target_servings) / float(base_servings)), 2)


# THUẬT TOÁN: Quy đổi Định lượng Hiển thị & Gợi ý Gia vị Phi tuyến Theo Khẩu phần (`TP 10`)
# Cơ chế: Phân tích số/phân số dẫn đầu trong `display_quantity` (vd: `1/2 củ`, `2 quả`, `300 g`) để nhân
#         theo tỷ lệ `n_new / n_base`; riêng gia vị/pantry sinh gợi ý lũy thừa `ratio^0.75` tránh quá mặn.
# Độ phức tạp: Time O(1), Space O(1).
def scale_display_quantity(
    display_quantity: str | None,
    base_servings: int,
    target_servings: int,
) -> str | None:
    """Scale leading numeric/fractional quantity in `display_quantity` cleanly when servings change."""
    if not display_quantity or base_servings <= 0 or target_servings <= 0:
        return display_quantity
    if target_servings == base_servings:
        return display_quantity
    match = _LEADING_QTY_RE.match(display_quantity)
    if not match:
        return display_quantity
    raw_num, rest = match.group(1), match.group(2).strip()
    if "/" in raw_num:
        num_s, den_s = raw_num.split("/", 1)
        den_val = float(den_s)
        if den_val == 0:
            return display_quantity
        val = float(num_s) / den_val
    else:
        val = float(raw_num)
    scaled = val * (float(target_servings) / float(base_servings))
    formatted = f"{int(round(scaled))}" if abs(scaled - round(scaled)) < 1e-6 else f"{round(scaled, 2):g}"
    return f"{formatted} {rest}".strip() if rest else formatted


def build_spice_scaling_hint(
    base_grams: float | None,
    category: str,
    role: str,
    base_servings: int,
    target_servings: int,
) -> str | None:
    """Return sublinear spice/pantry scaling advisory (`ratio^0.75`) when servings differ from base."""
    if base_servings <= 0 or target_servings <= 0 or target_servings == base_servings:
        return None
    if category not in ("pantry", "spice") and role != "spice":
        return None
    ratio = float(target_servings) / float(base_servings)
    if base_grams is not None and base_grams > 0:
        sublinear_g = round(float(base_grams) * (ratio ** 0.75), 1)
        return (
            f"Gia vị không nên nhân tuyến tính hoàn toàn: gợi ý điều chỉnh quanh ~{sublinear_g:g}g "
            f"(lũy thừa 0.75) và nêm lại theo khẩu vị."
        )
    return "Gia vị không nên nhân tuyến tính hoàn toàn; hãy nêm nếm từ từ theo khẩu vị."


# THUẬT TOÁN: Ước tính Dinh dưỡng Tầng 2 USDA Có Bảo vệ Nguyên liệu Tùy chọn (`TP 11`, `MATH-07`)
# Cơ chế: `N_k(r) = sum_i (m_i / 100) * V_{i,k}`. Nếu nguyên liệu BẮT BUỘC thiếu khối lượng hoặc dữ liệu USDA
#         thì trả `None` (chống bịa số `NFR-07`). Nếu chỉ nguyên liệu TÙY CHỌN thiếu USDA thì bỏ qua riêng
#         mục đó, tính `usda_coverage_ratio` và ghi rõ cảnh báo minh bạch + ghi chú raw-vs-cooked.
# Độ phức tạp: Time O(|I_r|), Space O(|I_r|).
def estimate_usda_nutrition(
    ingredients: Sequence[PortionIngredientInput],
    nutrient_map: dict[str, IngredientNutrient100g],
    base_servings: int = 2,
    target_servings: int | None = None,
) -> USDANutritionEstimate | None:
    """Compute Tier-2 USDA nutrition estimate N_k(r) = sum_i (m_i / 100) * V_{i,k} (`TP 11`, `MATH-07`).

    Returns `None` (falling back safely to Tier-1 qualitative tags) if the recipe has no ingredients
    or any REQUIRED ingredient lacks `base_grams > 0` or a verified USDA `IngredientNutrient100g` entry.
    Optional ingredients missing USDA data are gracefully excluded with transparent coverage notes.
    """
    if not ingredients or base_servings <= 0:
        return None

    eff_servings = base_servings if target_servings is None else target_servings
    if eff_servings <= 0:
        raise ValueError("Số khẩu phần (servings) bắt buộc > 0.")

    scaling_factor = float(eff_servings) / float(base_servings)

    total_kcal = 0.0
    total_protein = 0.0
    total_fat = 0.0
    total_carb = 0.0
    source_urls: list[str] = []
    seen_urls: set[str] = set()
    counted_items = 0
    eligible_items = 0
    excluded_optional_notes: list[str] = []

    for item in ingredients:
        if item.base_grams is None or item.base_grams <= 0:
            if item.is_required:
                return None
            continue

        eligible_items += 1
        nutr = nutrient_map.get(item.ingredient_id)
        if nutr is None:
            if item.is_required:
                return None
            label = item.name_vi or item.ingredient_id
            excluded_optional_notes.append(
                f"Chưa tính nguyên liệu tùy chọn '{label}' do chưa có dữ liệu USDA per-100g."
            )
            continue

        scaled_grams = float(item.base_grams) * scaling_factor
        ratio = scaled_grams / 100.0
        total_kcal += ratio * float(nutr.kcal_100g)
        total_protein += ratio * float(nutr.protein_100g)
        total_fat += ratio * float(nutr.fat_100g)
        total_carb += ratio * float(nutr.carb_100g)
        counted_items += 1

        if nutr.source_url and nutr.source_url not in seen_urls:
            seen_urls.add(nutr.source_url)
            source_urls.append(nutr.source_url)

    if counted_items == 0:
        return None

    coverage_ratio = round(float(counted_items) / float(max(1, eligible_items)), 4)

    return USDANutritionEstimate(
        kcal=round(total_kcal, 2),
        protein_g=round(total_protein, 2),
        fat_g=round(total_fat, 2),
        carb_g=round(total_carb, 2),
        source_urls=source_urls,
        scaling_factor=round(scaling_factor, 4),
        scaling_warning_vi=PORTION_SCALING_WARNING_VI if eff_servings != base_servings else None,
        usda_coverage_ratio=coverage_ratio,
        excluded_optional_notes_vi=excluded_optional_notes,
        raw_portion_note_vi=RAW_PORTION_NOTE_VI,
    )
