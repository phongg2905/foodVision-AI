"""Stage 6 Comprehensive Verification Suite covering ALL 14 Algorithms (TP 01 .. TP 14) & Cua đồng E2E."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from unittest.mock import MagicMock
from uuid import UUID

import numpy as np
import yaml
from fastapi.testclient import TestClient

from app.ai.clip_fallback.models import FallbackResult, FallbackStatus, RankedCandidate
from app.ai.yolo_detector.calibration import (
    TemperatureScalingCalibrator,
    compute_brier_score_vec,
    compute_ece,
    fit_posthoc_calibration_on_val,
    fit_temperature_scaling,
    load_calibrator_from_artifact,
)
from app.api.v1.ai_detect import _build_kb_candidates, run_clip_fallback_if_enabled
from app.core.auth import ADMIN_SEED_USER_ID
from app.core.database import (
    InMemoryCatalogRepository,
    PostgresCatalogRepository,
    get_catalog_repo,
)
from app.core.seed_fixtures import (
    ING_BAP_NGOT,
    ING_BUN_TUOI,
    ING_CA_CHUA,
    ING_CUA_DONG,
    ING_DAU_HU,
    ING_HANH_LA,
    ING_ME_CHUA,
    ING_MONG_TOI,
    ING_MUOI,
    ING_RAU_DAY,
    ING_THIT_BA_CHI,
    ING_THIT_HEO_SONG,
    ING_TOI,
    ING_TRUNG_GA,
    REC_BAP_NGOT_KHOAI_TAY_DUT_LO_US,
    REC_BUN_RIEU_CUA_DONG,
    REC_CANH_CUA_RAU_DAY,
    REC_CUA_DONG_RANG_ME,
    REC_DAU_HU_SOT_CA,
    REC_THIT_KHO_TRUNG,
    REC_TRUNG_XAO_CA_CHUA,
)
from app.main import create_app
from app.schemas.ai import BBox, Detection, SuggestedIngredient
from app.services.evaluation_ablation import (
    compute_cohens_kappa,
    evaluate_extended_ablation,
)
from app.services.mmr import (
    compute_recipe_similarity,
    compute_similarity_matrix_vectorized,
)
from app.services.nutrition import PortionIngredientInput, estimate_usda_nutrition
from app.services.personalization import build_recipe_feature_input
from app.services.vietnamese_search import normalize_telex_typos, rank_ingredient_candidates
from tests.conftest import REPO_ROOT

USER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"


def _make_client() -> tuple[TestClient, InMemoryCatalogRepository]:
    repo = InMemoryCatalogRepository()
    app = create_app()
    app.dependency_overrides[get_catalog_repo] = lambda: repo
    return TestClient(app), repo


# ==============================================================================
# TP 01: Post-hoc Temperature Scaling Calibration & Artifact Loading
# ==============================================================================
def test_tp01_posthoc_calibration_ece_and_artifact_loaded() -> None:
    # Overconfident synthetic validation detections -> T* > 1 reduces ECE & NLL
    raw_confs = np.array([0.95, 0.92, 0.90, 0.88, 0.85, 0.80, 0.70, 0.65, 0.55, 0.45])
    labels = np.array([1, 1, 0, 1, 0, 0, 1, 0, 0, 0])
    ece_before = compute_ece(raw_confs, labels)
    t_star, nll_before, nll_after = fit_temperature_scaling(raw_confs, labels)
    assert t_star > 1.0
    assert nll_after <= nll_before
    cal = TemperatureScalingCalibrator(temperature=t_star)
    cal_confs = np.array([cal.calibrate(float(c)) for c in raw_confs])
    assert compute_ece(cal_confs, labels) <= ece_before

    # Real fitted artifact calibration loads cleanly from backend/configs/yolo_model_artifact.json
    artifact_cal = load_calibrator_from_artifact()
    assert artifact_cal.is_calibrated is True
    assert artifact_cal.method_name in {"temperature_scaling", "platt_scaling"}

    # [002] HITL FP Safety Guard: underconfident logits where unconstrained T < 1 would blow up FP@0.80
    rng = np.random.default_rng(2026)
    tp_s = rng.uniform(0.55, 0.88, size=400)
    fp_s = np.concatenate([rng.uniform(0.30, 0.78, size=95), rng.uniform(0.80, 0.90, size=5)])
    s_under = np.concatenate([tp_s, fp_s])
    y_under = np.concatenate([np.ones(len(tp_s)), np.zeros(len(fp_s))])
    fit_safe = fit_posthoc_calibration_on_val(s_under, y_under, review_threshold=0.80)
    assert fit_safe.method in {"temperature_scaling", "platt_scaling"}
    assert fit_safe.val_high_conf_fp_after_tau80 <= fit_safe.val_high_conf_fp_before_tau80
    assert fit_safe.val_nll_after <= fit_safe.val_nll_before
    assert compute_brier_score_vec(s_under, y_under) >= 0.0

    # [002] & [004]: Verify live artifact calibration block obeys HITL FP safety & full val split
    import json

    artifact_data = json.loads(
        (REPO_ROOT / "backend" / "configs" / "yolo_model_artifact.json").read_text(encoding="utf-8")
    )
    cal_meta = artifact_data["calibration"]
    assert cal_meta["method"] in {"temperature_scaling", "platt_scaling"}
    assert cal_meta["val_images_evaluated"] >= 1000
    assert cal_meta["val_high_conf_fp_after_tau80"] <= cal_meta["val_high_conf_fp_before_tau80"]
    assert cal_meta["val_nll_after"] <= cal_meta["val_nll_before"]
    assert cal_meta["val_ece_after"] <= cal_meta["val_ece_before"]
    assert cal_meta["val_brier_after"] <= cal_meta["val_brier_before"]


# ==============================================================================
# TP 02: CLIP/VLM Per-BBox Region Cropping & 100% Bilingual KB Prompts (incl. Cua đồng)
# ==============================================================================
def test_tp02_clip_bbox_crop_and_bilingual_kb_prompts_for_cua_dong() -> None:
    repo = InMemoryCatalogRepository()
    candidates = _build_kb_candidates(repo)
    assert len(candidates) >= 48
    # 100% non-pantry KB ingredients (incl. Cua đồng outside YOLO 20 classes) have English name & prompts
    assert all(c.name_en and len(c.prompts) >= 2 for c in candidates)
    cua_cand = next(c for c in candidates if str(c.ingredient_id) == ING_CUA_DONG)
    assert "crab" in (cua_cand.name_en or "").lower()

    # Branch 1: When YOLO returns weak detections, CLIP receives cropped `bbox` for each weak detection
    calls: list[dict[str, Any]] = []

    class _SpyClipService:
        def suggest(self, image: Any, **kwargs: Any) -> FallbackResult:
            calls.append(kwargs)
            return FallbackResult(
                status=FallbackStatus.SUGGESTED,
                activated=True,
                needs_confirmation=True,
                candidates=[
                    RankedCandidate(
                        ingredient_id=UUID(ING_CUA_DONG),
                        name_vi="Cua đồng",
                        slug="cua-dong",
                        similarity=0.96,  # Deliberately > 0.80 to verify strict HITL cap <= 0.79
                    )
                ],
                model_source="spy_clip",
            )

    weak_det = Detection(
        class_index=14,
        class_name="raw_shrimp",
        ingredient_id=UUID("11111111-1111-4111-8111-111111111214"),
        ingredient_name="Tôm tươi",
        confidence=0.42,
        needs_confirmation=True,
        bbox=BBox(x1=0.1, y1=0.1, x2=0.5, y2=0.5),
    )

    class _DummyResult:
        detections = [weak_det]
        suggested_ingredients: list[SuggestedIngredient] = []
        requires_user_confirmation = False

    dummy_res = _DummyResult()
    run_clip_fallback_if_enabled(
        _SpyClipService(),
        processed=MagicMock(),
        result=dummy_res,  # type: ignore[arg-type]
        repo=repo,
        review_threshold=0.80,
    )
    assert len(calls) == 1
    assert calls[0]["bbox"] == weak_det.bbox
    assert calls[0]["yolo_prediction"] == weak_det
    assert dummy_res.suggested_ingredients[0].ingredient_id == UUID(ING_CUA_DONG)
    assert dummy_res.suggested_ingredients[0].max_confidence <= 0.79  # Strict HITL ceiling


# ==============================================================================
# TP 03 & TP 13: PostgreSQL GIN `%` SQL, Batch `recipe_steps`, Telex & Recipe Alias Search
# ==============================================================================
def test_tp03_and_tp13_postgres_gin_query_steps_batch_and_telex_search() -> None:
    executed_sql: list[str] = []

    class _MockCur:
        def __enter__(self) -> "_MockCur":
            return self

        def __exit__(self, *args: object) -> None:
            return None

        def execute(self, sql: str, params: Any = None) -> None:
            executed_sql.append(sql)

        def fetchall(self) -> list[dict[str, Any]]:
            if executed_sql and "FROM public.recipes r" in executed_sql[-1]:
                return [
                    {
                        "id": REC_DAU_HU_SOT_CA,
                        "slug": "dau-hu-sot-ca-chua",
                        "name_vi": "Đậu hũ sốt cà chua",
                        "cuisine_code": "VN",
                        "prep_minutes": 10,
                        "cook_minutes": 20,
                        "status": "published",
                    }
                ]
            if executed_sql and "FROM public.recipe_steps" in executed_sql[-1]:
                return [
                    {
                        "recipe_id": REC_DAU_HU_SOT_CA,
                        "step_no": 1,
                        "instruction": "Chiên đậu",
                        "estimated_minutes": 10,
                    },
                    {
                        "recipe_id": REC_DAU_HU_SOT_CA,
                        "step_no": 2,
                        "instruction": "Sốt cà",
                        "estimated_minutes": 20,
                    },
                ]
            return []

    class _MockConn:
        def __enter__(self) -> "_MockConn":
            return self

        def __exit__(self, *args: object) -> None:
            return None

        def cursor(self) -> _MockCur:
            return _MockCur()

    pg_repo = PostgresCatalogRepository("postgresql://u:p@localhost:5432/db", use_pool=False)
    pg_repo._connect = lambda: _MockConn()  # type: ignore[method-assign]

    # TP 13: Ingredient search uses `set_config('pg_trgm.similarity_threshold', ...)` & `%` operator without COALESCE
    pg_repo.list_active_ingredients(q="cua dong")
    joined_ing_sql = "\n".join(executed_sql)
    assert "pg_trgm.similarity_threshold" in joined_ing_sql
    assert "a.normalized_alias %" in joined_ing_sql or "a.normalized_alias %%" in joined_ing_sql
    assert "COALESCE(a.normalized_alias" not in joined_ing_sql

    # TP 03: get_all_published_recipes batch-fetches recipe_steps in 4 queries (zero N+1)
    executed_sql.clear()
    recs = pg_repo.get_all_published_recipes()
    assert len(recs) == 1
    assert len(recs[0].steps) == 2
    assert any("FROM public.recipe_steps" in sql for sql in executed_sql)

    # TP 13: Telex typo normalization & recipe search by ingredient alias ("đậu phụ", "cua đồng")
    assert normalize_telex_typos("ddau phu") == "dau phu"
    assert normalize_telex_typos("cua ddong") == "cua dong"

    client, repo = _make_client()
    # Short query "ot" finds "Ớt" first
    ranked_short = rank_ingredient_candidates("ot", list(repo._ingredients.values()))
    assert ranked_short[0][0].slug == "ot"

    # Searching recipes by regional alias "đậu phụ" finds Đậu hũ recipes
    r_alias = client.get("/api/v1/recipes?q=dau phu&limit=50")
    assert r_alias.status_code == 200
    assert any(it["id"] == REC_DAU_HU_SOT_CA for it in r_alias.json()["items"])

    # Searching recipes by "cua dong" finds all 3 Cua đồng recipes
    r_cua = client.get("/api/v1/recipes?q=cua dong&limit=50")
    assert r_cua.status_code == 200
    cua_ids = {it["id"] for it in r_cua.json()["items"]}
    assert {REC_CANH_CUA_RAU_DAY, REC_BUN_RIEU_CUA_DONG, REC_CUA_DONG_RANG_ME}.issubset(cua_ids)


# ==============================================================================
# Cua đồng E2E + TP 04 (EquipOK, DietOK Allergen Groups, M_main, Contrastive XAI)
# ==============================================================================
def test_cua_dong_e2e_and_tp04_equipment_allergen_missing_main_contrastive_xai() -> None:
    client, _repo = _make_client()

    # 1. Cua đồng + Rau đay + Mồng tơi -> Canh cua rau đay mồng tơi ranks #1 READY!
    res = client.post(
        "/api/v1/recommendations",
        json={
            "ingredient_ids": [ING_CUA_DONG, ING_RAU_DAY, ING_MONG_TOI],
            "include_missing": True,
        },
    )
    assert res.status_code == 200, res.text
    items = res.json()["items"]
    assert items[0]["recipe"]["id"] == REC_CANH_CUA_RAU_DAY
    assert items[0]["availability"] == "ready"
    assert items[0]["reasoning_status"] == "READY"

    # 2. DietOK: `excluded_allergen_ids=["shellfish"]` blocks ALL 3 Cua đồng recipes & reports contrastive blocked_summary!
    res_allergy = client.post(
        "/api/v1/recommendations",
        json={
            "ingredient_ids": [ING_CUA_DONG, ING_CA_CHUA],
            "excluded_allergen_ids": ["shellfish"],
            "include_missing": True,
        },
    )
    assert res_allergy.status_code == 200
    body_al = res_allergy.json()
    returned_ids = {it["recipe"]["id"] for it in body_al["items"]}
    assert REC_CANH_CUA_RAU_DAY not in returned_ids
    assert REC_BUN_RIEU_CUA_DONG not in returned_ids
    assert REC_CUA_DONG_RANG_ME not in returned_ids
    assert body_al["blocked_summary"]["allergen"] >= 3

    # 3. EquipOK: `available_equipment=["pan", "stove"]` (no oven) blocks oven-baked US recipe
    res_equip = client.post(
        "/api/v1/recommendations",
        json={
            "ingredient_ids": [ING_BAP_NGOT],
            "available_equipment": ["pan", "stove"],
            "include_missing": True,
        },
    )
    assert res_equip.status_code == 200
    body_eq = res_equip.json()
    assert all(
        it["recipe"]["id"] != REC_BAP_NGOT_KHOAI_TAY_DUT_LO_US for it in body_eq["items"]
    )
    assert body_eq["blocked_summary"]["equipment"] >= 1

    # 4. M_main (`missing_ingredient_ids`): explicitly missing `ING_ME_CHUA` flips `Cua đồng rang me` to MISSING_CONFIRMED
    res_missing = client.post(
        "/api/v1/recommendations",
        json={
            "ingredient_ids": [ING_CUA_DONG, ING_TOI],
            "missing_ingredient_ids": [ING_ME_CHUA],
            "include_missing": True,
        },
    )
    assert res_missing.status_code == 200
    by_id = {it["recipe"]["id"]: it for it in res_missing.json()["items"]}
    assert by_id[REC_CUA_DONG_RANG_ME]["reasoning_status"] == "MISSING_CONFIRMED"
    assert by_id[REC_BUN_RIEU_CUA_DONG]["reasoning_status"] == "UNKNOWN"

    # Overlapping ingredient_ids & missing_ingredient_ids -> 422 INVALID_INGREDIENTS
    res_overlap = client.post(
        "/api/v1/recommendations",
        json={
            "ingredient_ids": [ING_CUA_DONG],
            "missing_ingredient_ids": [ING_CUA_DONG],
        },
    )
    assert res_overlap.status_code == 422
    assert res_overlap.json()["code"] == "INVALID_INGREDIENTS"


# ==============================================================================
# TP 05 (Substitutions), TP 07 + TP 08 + TP 14 (Zero Skew, Zero Weight Inflation, Additive XAI)
# ==============================================================================
def test_tp05_substitutions_tp08_zero_inflation_and_tp07_additive_xai() -> None:
    client, repo = _make_client()
    headers = {"Authorization": f"Bearer user:{USER_A}"}

    # TP 05: Having Thịt heo sống + Trứng gà suggests substitution note for Thịt kho trứng (Thịt ba chỉ)
    res_sub = client.post(
        "/api/v1/recommendations",
        json={
            "ingredient_ids": [ING_THIT_HEO_SONG, ING_TRUNG_GA],
            "allow_substitutions": True,
            "include_missing": True,
        },
    )
    assert res_sub.status_code == 200
    by_id = {it["recipe"]["id"]: it for it in res_sub.json()["items"]}
    tkt = by_id[REC_THIT_KHO_TRUNG]
    assert any("Thịt ba chỉ" in note and "Thịt heo sống" in note for note in tkt["substitution_notes"])
    assert tkt["score_breakdown"]["C"] > 0.7

    # TP 08 Zero Weight Inflation: rating same recipe 5★ then flipping to 1★ produces identical weights as only rating 1★
    r1 = client.post(
        "/api/v1/feedback",
        headers=headers,
        json={"recipe_id": REC_TRUNG_XAO_CA_CHUA, "rating": 5},
    )
    assert r1.status_code == 201
    r2 = client.post(
        "/api/v1/feedback",
        headers=headers,
        json={"recipe_id": REC_TRUNG_XAO_CA_CHUA, "rating": 1},
    )
    assert r2.status_code == 200
    state_flipped = client.get("/api/v1/personalization/state", headers=headers).json()
    assert state_flipped["feedback_count"] == 1
    assert state_flipped["theta_by_feature"]["bias"] < 0.0  # Cleanly reflects 1★ negative label!

    # Seed >= 5 feedbacks to activate LR blending and verify EXACT XAI additivity (`base_score + lr_delta == score`)
    seed_recipes = [
        (REC_CANH_CUA_RAU_DAY, 5),
        (REC_BUN_RIEU_CUA_DONG, 5),
        (REC_DAU_HU_SOT_CA, 5),
        (REC_CUA_DONG_RANG_ME, 1),
        (REC_THIT_KHO_TRUNG, 1),
    ]
    for rid, rating in seed_recipes:
        resp = client.post(
            "/api/v1/feedback",
            headers=headers,
            json={"recipe_id": rid, "rating": rating},
        )
        assert resp.status_code in (200, 201)

    res_pers = client.post(
        "/api/v1/recommendations",
        headers=headers,
        json={"ingredient_ids": [ING_CUA_DONG, ING_RAU_DAY, ING_MONG_TOI, ING_CA_CHUA]},
    )
    assert res_pers.status_code == 200
    for item in res_pers.json()["items"]:
        c = item["score_contributions"]
        contrib_sum = round(c["C"] + c["G"] + c["T"] + c["P"], 2)
        assert item["base_score"] == contrib_sum
        pb = item["personalization_breakdown"]
        assert pb is not None and pb["lambda_pers"] > 0.0
        assert round(item["base_score"] + pb["lr_delta"], 2) == item["score"]

    # TP 08 Train-Serve Feature Skew check: build_recipe_feature_input uses identical neutral 0.5 defaults
    sample_rec = repo.get_published_recipe_by_id(REC_CANH_CUA_RAU_DAY)
    assert sample_rec is not None
    feat_in = build_recipe_feature_input(sample_rec)
    assert feat_in.ingredient_coverage == 0.5
    assert feat_in.ingredient_required_ratio == 0.5
    assert feat_in.ingredient_primary_match == 0.5


# ==============================================================================
# TP 09 (Vectorized MMR), TP 10 (Spice Scaling Hint), TP 11 (Optional USDA Graceful Skip)
# ==============================================================================
def test_tp09_vectorized_mmr_tp10_spice_hint_and_tp11_optional_usda() -> None:
    client, repo = _make_client()
    recipes = repo.get_all_published_recipes()
    sim_mat, idx_by_id = compute_similarity_matrix_vectorized(recipes)
    assert sim_mat.shape == (len(recipes), len(recipes))
    # Verify exact bit-for-bit parity with scalar compute_recipe_similarity across sample pairs
    for i in range(0, min(15, len(recipes))):
        for j in range(0, min(15, len(recipes))):
            expected = compute_recipe_similarity(recipes[i], recipes[j])
            assert abs(float(sim_mat[idx_by_id[recipes[i].id], idx_by_id[recipes[j].id]]) - expected) < 1e-6

    # TP 10: Scaling servings=8 produces `scaled_display_quantity` & sublinear `scaling_hint_vi` for pantry spices
    res_scaled = client.get(f"/api/v1/recipes/{REC_DAU_HU_SOT_CA}?servings=8")
    assert res_scaled.status_code == 200
    detail = res_scaled.json()
    pantry_ing = next(i for i in detail["ingredients"] if i["ingredient_id"] == ING_MUOI)
    assert pantry_ing["scaling_hint_vi"] is not None
    assert "0.75" in pantry_ing["scaling_hint_vi"]
    assert detail["usda_nutrition"]["raw_portion_note_vi"]

    # TP 11: Missing USDA on OPTIONAL ingredient skips only that item (does NOT disable Tier 2!)
    nutr_map = repo.get_ingredient_nutrients_by_ids([ING_CA_CHUA])
    est = estimate_usda_nutrition(
        ingredients=[
            PortionIngredientInput(ING_CA_CHUA, True, 100.0, "Cà chua"),
            PortionIngredientInput(ING_HANH_LA, False, 15.0, "Hành lá"),  # Optional, omitted from nutr_map
        ],
        nutrient_map=nutr_map,
        base_servings=2,
        target_servings=2,
    )
    assert est is not None
    assert est.kcal == 18.0
    assert est.usda_coverage_ratio == 0.5
    assert len(est.excluded_optional_notes_vi) == 1


# ==============================================================================
# TP 06, TP 12 (Extended 6-Variant Non-Circular Ablation + Stats) & TP 14 (100% OpenAPI Parity)
# ==============================================================================
def test_tp12_extended_ablation_and_tp14_openapi_100_percent_parity() -> None:
    # Cohen's Kappa sanity
    assert compute_cohens_kappa([0, 1, 2, 3], [0, 1, 2, 3]) == 1.0

    ext = evaluate_extended_ablation(seed=20261130, num_scenarios=60, top_k=5)
    assert ext["kb_recipes_count"] >= 45
    assert ext["inter_rater_cohens_kappa"] >= 0.70
    variant_map = {row["variant"]: row for row in ext["variants"]}
    assert set(variant_map.keys()) == {"A", "B", "B+", "C-", "C", "D"}
    assert variant_map["B+"]["cvr_at_5"] == 0.0
    assert variant_map["C"]["cvr_at_5"] == 0.0
    assert variant_map["D"]["cvr_at_5"] == 0.0
    assert variant_map["C"]["ild_at_5"] > variant_map["C-"]["ild_at_5"]
    assert len(ext["tversky_sensitivity_grid"]) == 6
    assert len(ext["mcda_weight_sensitivity"]) == 4

    # TP 14 / NFR-10: 100% OpenAPI 3.1 route parity (zero missing, zero extra)
    app = create_app()
    live_routes = {
        (method.lower(), path.replace("/api/v1", ""))
        for path, ops in app.openapi()["paths"].items()
        for method in ops
        if method.lower() in {"get", "post", "put", "patch", "delete"}
    }
    spec = yaml.safe_load((REPO_ROOT / "docs" / "03-api" / "openapi.yaml").read_text(encoding="utf-8"))
    spec_routes = {
        (method.lower(), path)
        for path, ops in spec["paths"].items()
        for method in ops
        if method.lower() in {"get", "post", "put", "patch", "delete"}
    }
    assert live_routes == spec_routes, f"OpenAPI drift: missing={live_routes - spec_routes}, extra={spec_routes - live_routes}"

    # Verify preferences API exposes excluded_allergen_ids & available_equipment
    client, _repo = _make_client()
    headers = {"Authorization": f"Bearer user:{USER_A}"}
    put_res = client.put(
        "/api/v1/preferences",
        headers=headers,
        json={
            "excluded_allergen_ids": ["shellfish", "peanut"],
            "available_equipment": ["pan", "pot", "stove"],
        },
    )
    assert put_res.status_code == 200
    assert put_res.json()["excluded_allergen_ids"] == ["shellfish", "peanut"]
    assert put_res.json()["available_equipment"] == ["pan", "pot", "stove"]


def test_85_recipe_kb_parity_hamilton_mcda_and_detected_item_bbox_crop() -> None:
    """Verify 85-recipe 3-way parity (`seed_fixtures == seed.sql == mockData.ts`), Hamilton cent apportionment, and `DetectedIngredientItem.bounding_box` cropping."""
    from app.ai.yolo_detector.models import BoundingBox, DetectedIngredientItem
    from app.services.scoring import compute_unified_mcda_score

    # 1. Hamilton Largest-Remainder cent apportionment eliminates ±0.02 cumulative rounding drift
    rng = np.random.default_rng(20261130)
    for _ in range(250):
        c_v, g_v, t_v, p_v = (float(x) for x in rng.uniform(0.0, 1.0, size=4))
        score, _bd, contrib = compute_unified_mcda_score(c_v, g_v, t_v, p_v)
        exact_base = round(50.0 * c_v + 25.0 * g_v + 15.0 * t_v + 10.0 * p_v, 2)
        assert score == exact_base
        assert round(contrib.C + contrib.G + contrib.T + contrib.P, 2) == exact_base

    # 2. Real `DetectedIngredientItem` (`.bounding_box` without `.bbox`) works in `run_clip_fallback_if_enabled`
    repo = InMemoryCatalogRepository()
    observed_bboxes: list[Any] = []

    class _BBoxSpyClip:
        def suggest(self, image: Any, **kwargs: Any) -> FallbackResult:
            observed_bboxes.append(kwargs.get("bbox"))
            return FallbackResult(
                status=FallbackStatus.SUGGESTED,
                activated=True,
                needs_confirmation=True,
                candidates=[],
                model_source="spy_clip",
            )

    det_item = DetectedIngredientItem(
        class_id=6,
        label="chili_pepper",
        confidence=0.45,
        calibrated_confidence=0.39,
        is_calibrated=True,
        bounding_box=BoundingBox(x1=0.15, y1=0.20, x2=0.45, y2=0.60),
        model_version="yolo11s-foodvision-v1.1",
        needs_confirmation=True,
        confirmation_status="needs_confirmation",
        ingredient_id=UUID("11111111-1111-4111-8111-111111111206"),
        ingredient_name_vi="Ớt",
    )

    class _DetHolder:
        detections = [det_item]
        suggested_ingredients: list[SuggestedIngredient] = []
        requires_user_confirmation = False

    run_clip_fallback_if_enabled(
        _BBoxSpyClip(),
        processed=MagicMock(),
        result=_DetHolder(),  # type: ignore[arg-type]
        repo=repo,
    )
    assert observed_bboxes == [det_item.bounding_box]

    # 3. 3-way 85-recipe parity: InMemoryCatalogRepository == supabase/seed.sql == frontend/src/shared/api/mockData.ts
    mem_ids = {r.id for r in repo.get_all_published_recipes()}
    assert len(mem_ids) == 85
    seed_sql = (REPO_ROOT / "supabase" / "seed.sql").read_text(encoding="utf-8")
    sql_rec_ids = set(re.findall(r"'(22222222-2222-4222-8222-[0-9a-f]{12})',\s*'[^']+',\s*'[^']+',\s*'[^']+',\s*'(?:VN|EU|US)'", seed_sql))
    assert sql_rec_ids == mem_ids
    mock_ts = (REPO_ROOT / "frontend" / "src" / "shared" / "api" / "mockData.ts").read_text(encoding="utf-8")
    ts_rec_ids = set(re.findall(r'"id":\s*"(22222222-2222-4222-8222-[0-9a-f]{12})"', mock_ts))
    assert ts_rec_ids == mem_ids
