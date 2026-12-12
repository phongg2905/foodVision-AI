"""Deterministic Single-Source-of-Truth Synchronizer (`TP 03`, `TP 05`, `TP 09`, `TP 11`).

Synchronizes `supabase/seed.sql` (including `recipes`, `recipe_ingredients`, `recipe_steps`, and
`ingredient_substitutions`) and `frontend/src/shared/api/mockData.ts` 1:1 from
`InMemoryCatalogRepository()` (`seed_fixtures.py` + `seed_kb_extended.py` + `seed_kb_catalog_v2.py`).
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import InMemoryCatalogRepository  # noqa: E402
from app.services.coverage import INGREDIENT_SUBSTITUTIONS  # noqa: E402

SEED_SQL_PATH = REPO_ROOT / "supabase" / "seed.sql"
MOCK_DATA_TS_PATH = REPO_ROOT / "frontend" / "src" / "shared" / "api" / "mockData.ts"


def _sql_str(val: str | None) -> str:
    if val is None:
        return "NULL"
    escaped = val.replace("'", "''")
    return f"'{escaped}'"


def _sql_equip(equip: list[str]) -> str:
    if not equip:
        return "ARRAY[]::text[]"
    inner = ", ".join(_sql_str(e) for e in equip)
    return f"ARRAY[{inner}]"


# THUẬT TOÁN: Đồng bộ Nguyên tử Cơ sở Tri thức Backend sang `supabase/seed.sql` & `mockData.ts` (`TP 03`)
# Cơ chế: Đọc duy nhất nguồn chuẩn `InMemoryCatalogRepository`, kiểm tra tính duy nhất của `id` & `slug`,
#         sinh khối SQL UPSERT idempotent cho 82 công thức + đồ thị thay thế nguyên liệu và tệp TypeScript `mockData.ts`.
# Độ phức tạp: Time O(R * I_r), Space O(R * I_r).
def sync_all() -> None:
    repo = InMemoryCatalogRepository()
    published = sorted(repo.get_all_published_recipes(), key=lambda r: r.id)
    seen_ids: set[str] = set()
    seen_slugs: set[str] = set()
    for rec in published:
        if rec.id in seen_ids:
            raise ValueError(f"Duplicate recipe id: {rec.id}")
        if rec.slug in seen_slugs:
            raise ValueError(f"Duplicate recipe slug: {rec.slug}")
        seen_ids.add(rec.id)
        seen_slugs.add(rec.slug)

    all_ings = list(repo._ingredients.values())
    active_ings = [i for i in all_ings if i.is_active]
    pantry_ings = sorted(
        (i for i in active_ings if i.category == "pantry"), key=lambda i: i.id
    )
    main_ings = sorted(
        (i for i in active_ings if i.category != "pantry"), key=lambda i: i.id
    )
    ing_name_map = {i.id: i.name_vi for i in all_ings}

    # 1. Build SQL Section 6 (`ingredient_substitutions` + `recipes` + `recipe_ingredients` + `recipe_steps`)
    sub_rows: list[str] = []
    for ing_id, pairs in sorted(INGREDIENT_SUBSTITUTIONS.items()):
        for sub_id, factor in pairs:
            note = f"Thay thế tương đương {ing_name_map.get(ing_id, ing_id)} bằng {ing_name_map.get(sub_id, sub_id)}"
            sub_rows.append(
                f"    ({_sql_str(ing_id)}, {_sql_str(sub_id)}, {factor:.2f}, {_sql_str(note)})"
            )

    rec_rows: list[str] = []
    ri_rows: list[str] = []
    step_rows: list[str] = []
    for rec in published:
        rec_rows.append(
            f"    ({_sql_str(rec.id)}, {_sql_str(rec.slug)}, {_sql_str(rec.name_vi)}, "
            f"{_sql_str(rec.description)}, {_sql_str(rec.cuisine_code)}, {_sql_str(rec.country_code or 'VN')}, "
            f"{_sql_str(rec.cooking_method or 'stir_fry')}, {_sql_equip(rec.required_equipment)}, "
            f"{int(rec.base_servings)}, {int(rec.prep_minutes)}, {int(rec.cook_minutes)}, "
            f"{float(rec.quality_score):.3f}, {_sql_str(rec.cover_image_url)}, "
            f"{_sql_str(rec.source_name or 'FoodVision Editorial')}, "
            f"{_sql_str(rec.source_url or f'https://foodvision.local/recipes/{rec.slug}')}, "
            f"{_sql_str(rec.content_license or 'CC-BY-4.0')}, 'published', '00000000-0000-4000-8000-000000000001')"
        )
        for ri in sorted(rec.ingredients, key=lambda x: x.sort_order):
            ri_rows.append(
                f"    ({_sql_str(rec.id)}, {_sql_str(ri.ingredient_id)}, "
                f"{'true' if ri.is_required else 'false'}, {_sql_str(ri.role)}, {_sql_str(ri.dish_role)}, "
                f"{float(ri.weight):.2f}, {float(ri.grams or 0.0):.2f}, {_sql_str(ri.display_quantity)}, {int(ri.sort_order)})"
            )
        for st in sorted(rec.steps, key=lambda x: x.step_no):
            est_sql = str(int(st.estimated_minutes)) if st.estimated_minutes is not None else "NULL"
            step_rows.append(
                f"    ({_sql_str(rec.id)}, {int(st.step_no)}, {_sql_str(st.instruction)}, {est_sql})"
            )

    sql_tail = (
        "-- ============================================================================\n"
        f"-- 6. {len(published)} PUBLISHED RECIPES & SUBSTITUTION GRAPH ACROSS VN / EU / US\n"
        "-- ============================================================================\n"
        "INSERT INTO public.ingredient_substitutions (\n"
        "    ingredient_id, substitute_ingredient_id, equivalence_factor, note_vi\n"
        ")\nVALUES\n"
        + ",\n".join(sub_rows)
        + "\nON CONFLICT (ingredient_id, substitute_ingredient_id) DO UPDATE\n"
        "SET equivalence_factor = EXCLUDED.equivalence_factor,\n"
        "    note_vi = EXCLUDED.note_vi;\n\n"
        "INSERT INTO public.recipes (\n"
        "    id, slug, name_vi, description, cuisine_code, country_code, cooking_method,\n"
        "    required_equipment, base_servings, prep_minutes, cook_minutes, quality_score,\n"
        "    cover_image_path, source_name, source_url, content_license, status, author_id\n"
        ")\nVALUES\n"
        + ",\n".join(rec_rows)
        + "\nON CONFLICT (id) DO UPDATE\n"
        "SET slug = EXCLUDED.slug,\n"
        "    name_vi = EXCLUDED.name_vi,\n"
        "    description = EXCLUDED.description,\n"
        "    cuisine_code = EXCLUDED.cuisine_code,\n"
        "    country_code = EXCLUDED.country_code,\n"
        "    cooking_method = EXCLUDED.cooking_method,\n"
        "    required_equipment = EXCLUDED.required_equipment,\n"
        "    base_servings = EXCLUDED.base_servings,\n"
        "    prep_minutes = EXCLUDED.prep_minutes,\n"
        "    cook_minutes = EXCLUDED.cook_minutes,\n"
        "    quality_score = EXCLUDED.quality_score,\n"
        "    cover_image_path = EXCLUDED.cover_image_path,\n"
        "    source_name = EXCLUDED.source_name,\n"
        "    source_url = EXCLUDED.source_url,\n"
        "    content_license = EXCLUDED.content_license,\n"
        "    status = EXCLUDED.status;\n\n"
        "-- CONFLICT-RESOLVED: Synchronize seed_fixtures.py and supabase/seed.sql 1:1 (ADR-013 v1.2.0)\n"
        "INSERT INTO public.recipe_ingredients (\n"
        "    recipe_id, ingredient_id, is_required, role, dish_role, weight, grams, display_quantity, sort_order\n"
        ")\nVALUES\n"
        + ",\n".join(ri_rows)
        + "\nON CONFLICT (recipe_id, ingredient_id) DO UPDATE\n"
        "SET is_required = EXCLUDED.is_required,\n"
        "    role = EXCLUDED.role,\n"
        "    dish_role = EXCLUDED.dish_role,\n"
        "    weight = EXCLUDED.weight,\n"
        "    grams = EXCLUDED.grams,\n"
        "    display_quantity = EXCLUDED.display_quantity,\n"
        "    sort_order = EXCLUDED.sort_order;\n\n"
        "INSERT INTO public.recipe_steps (recipe_id, step_no, instruction, estimated_minutes)\n"
        "VALUES\n"
        + ",\n".join(step_rows)
        + "\nON CONFLICT (recipe_id, step_no) DO UPDATE\n"
        "SET instruction = EXCLUDED.instruction,\n"
        "    estimated_minutes = EXCLUDED.estimated_minutes;\n\n"
        "COMMIT;\n"
    )

    old_seed = SEED_SQL_PATH.read_text(encoding="utf-8")
    sec6_re = re.compile(
        r"-- ============================================================================\r?\n-- 6\..*\Z",
        re.DOTALL,
    )
    if not sec6_re.search(old_seed):
        raise RuntimeError("Could not locate Section 6 marker in supabase/seed.sql")
    new_seed = sec6_re.sub(lambda _m: sql_tail, old_seed)
    SEED_SQL_PATH.write_text(new_seed, encoding="utf-8")

    # 2. Build frontend/src/shared/api/mockData.ts 1:1
    nutrient_map = repo.get_ingredient_nutrients_by_ids([i.id for i in all_ings])
    pantry_payload = [i.to_schema().model_dump(mode="json") for i in pantry_ings]
    main_payload = [i.to_schema().model_dump(mode="json") for i in main_ings]
    summaries_payload = [r.to_summary().model_dump(mode="json") for r in published]

    scoring_meta: dict[str, dict[str, object]] = {}
    details_payload: dict[str, dict[str, object]] = {}
    for rec in published:
        scoring_meta[rec.id] = {
            "cookingMethod": rec.cooking_method or "stir_fry",
            "rolesByIngredientId": {
                ri.ingredient_id: {
                    "role": ri.role,
                    "dishRole": ri.dish_role,
                    "weight": float(ri.weight),
                }
                for ri in rec.ingredients
            },
        }
        det = rec.to_detail(servings=rec.base_servings, nutrient_map=nutrient_map).model_dump(
            mode="json"
        )
        details_payload[rec.id] = det

    ts_content = (
        "import {\n"
        "  Ingredient,\n"
        "  RecipeDetail,\n"
        "  RecipeSummary,\n"
        "} from './types';\n\n"
        "/**\n"
        " * Danh mục 5 gia vị sẵn có trong bếp (category = 'pantry') đồng bộ 1-1 với backend/app/core/seed_fixtures.py & supabase/seed.sql:\n"
        " * Muối, Nước mắm, Dầu ăn, Đường, Tiêu xay (BR-04 & ADR-008).\n"
        " */\n"
        f"export const MOCK_PANTRY_INGREDIENTS: Ingredient[] = {json.dumps(pantry_payload, indent=2, ensure_ascii=False)};\n\n"
        "/**\n"
        f" * Danh mục {len(main_payload)} nguyên liệu chính chuẩn (category != 'pantry', bao gồm Cua đồng) đồng bộ 1-1 UUID & slug với Backend.\n"
        " */\n"
        f"export const MOCK_MAIN_INGREDIENTS: Ingredient[] = {json.dumps(main_payload, indent=2, ensure_ascii=False)};\n\n"
        "export const MOCK_ALL_INGREDIENTS: Ingredient[] = [\n"
        "  ...MOCK_MAIN_INGREDIENTS,\n"
        "  ...MOCK_PANTRY_INGREDIENTS,\n"
        "];\n\n"
        "/**\n"
        f" * Danh mục {len(summaries_payload)} công thức đã kiểm duyệt (VN / EU / US) đồng bộ 1-1 với Backend.\n"
        " */\n"
        f"export const MOCK_RECIPES: RecipeSummary[] = {json.dumps(summaries_payload, indent=2, ensure_ascii=False)};\n\n"
        "export type MockIngredientRole = 'core' | 'secondary' | 'spice' | 'optional';\n"
        "export type MockDishRole = 'main' | 'sub';\n\n"
        "export interface MockRecipeScoringMeta {\n"
        "  cookingMethod: string;\n"
        "  rolesByIngredientId: Record<\n"
        "    string,\n"
        "    {\n"
        "      role: MockIngredientRole;\n"
        "      dishRole: MockDishRole;\n"
        "      weight: number;\n"
        "    }\n"
        "  >;\n"
        "}\n\n"
        f"export const MOCK_RECIPE_SCORING_META: Record<string, MockRecipeScoringMeta> = {json.dumps(scoring_meta, indent=2, ensure_ascii=False)};\n\n"
        f"export const MOCK_RECIPE_DETAILS: Record<string, RecipeDetail> = {json.dumps(details_payload, indent=2, ensure_ascii=False)};\n\n"
        "const FALLBACK_ING_BY_ID = new Map(\n"
        "  MOCK_ALL_INGREDIENTS.map((item) => [item.id, item.name_vi] as const)\n"
        ");\n\n"
        "export function getIngredientNameById(\n"
        "  ingredientId: string,\n"
        "  knownIngredients?: Ingredient[]\n"
        "): string {\n"
        "  if (knownIngredients && knownIngredients.length > 0) {\n"
        "    const found = knownIngredients.find((item) => item.id === ingredientId);\n"
        "    if (found) return found.name_vi;\n"
        "  }\n"
        "  return (\n"
        "    FALLBACK_ING_BY_ID.get(ingredientId) ??\n"
        "    `Nguyên liệu (${ingredientId.slice(0, 6)})`\n"
        "  );\n"
        "}\n"
    )
    MOCK_DATA_TS_PATH.write_text(ts_content, encoding="utf-8")
    print(
        f"[SYNC-OK] Published recipes={len(published)}, active ingredients={len(active_ings)}, "
        f"substitutions={len(sub_rows)}"
    )


if __name__ == "__main__":
    sync_all()
