"""PostgreSQL database connection and repository abstraction for FoodVision AI.

Supports:
1. Supabase Transaction Pooler (port 6543, pgbouncer=true) with prepare_threshold=None.
2. Direct PostgreSQL connection (port 5432).
3. Pluggable Repository dependency injection for deterministic testing.
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Protocol
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from uuid import uuid4

logger = logging.getLogger(__name__)

from app.core.admin_repo import (
    DEFAULT_ADMIN_ID,
    InMemoryAdminMixin,
    PostgresAdminMixin,
)
from app.core.config import settings
from app.core.seed_fixtures import (
    MODEL_YOLO_V1_SHA256,
    build_default_seed_ai_model,
    build_default_seed_ingredients,
    build_default_seed_recipes,
)
from app.core.user_repo import (
    InMemoryUserMixin,
    PostgresUserMixin,
)
from app.schemas.catalog import Ingredient, IngredientCategory, NutritionTag
from app.schemas.recipes import (
    CuisineCode,
    NutritionEvidence,
    RecipeDetail,
    RecipeIngredientView,
    RecipeStepView,
    RecipeSummary,
)
from app.services.nutrition import (
    IngredientNutrient100g,
    PortionIngredientInput,
    build_spice_scaling_hint,
    estimate_usda_nutrition,
    scale_display_quantity,
    scale_portion_grams,
)
from app.services.vietnamese_search import norm_vi, rank_ingredient_candidates


def sanitize_psycopg_dsn(url: str) -> str:
    """Strip pgbouncer=true query param which psycopg does not recognize natively."""
    if not url:
        return ""
    parsed = urlparse(url)
    query_pairs = [(k, v) for k, v in parse_qsl(parsed.query) if k.lower() != "pgbouncer"]
    return urlunparse(parsed._replace(query=urlencode(query_pairs)))


def is_db_configured() -> bool:
    if os.getenv("USE_IN_MEMORY_CATALOG", "").strip().lower() in {"1", "true", "yes", "on"}:
        return False
    url = settings.database_url or settings.direct_url
    return bool(url and "[YOUR-PASSWORD]" not in url)


_VALID_SCAN_PROVENANCES = frozenset({"ai", "clip_assisted", "manual", "corrected"})


# CONFLICT-RESOLVED: Unify TV1 `resolve_cover_image_url` and PR #25 `_resolve_cover_image_url`
# into one canonical helper with backward-compatible `_resolve_cover_image_url` alias.
# THUẬT TOÁN: Chuẩn hóa Đường dẫn Ảnh bìa Công thức sang URL Công khai (Cover Image URL Resolver)
# Cơ chế: Giữ nguyên URL tuyệt đối `http://`/`https://` hoặc đường dẫn gốc `/`; chuyển đổi đường dẫn
#         tương đối trên Supabase Storage (`bucket/path.jpg`) thành `<SUPABASE_URL>/storage/v1/object/public/<path>`.
# Độ phức tạp: Time O(1), Space O(1).
def resolve_cover_image_url(path: str | None) -> str | None:
    """Resolve absolute image URLs or relative Supabase Storage object paths to public URLs."""
    if not path:
        return None
    cleaned = path.strip()
    if not cleaned:
        return None
    if cleaned.startswith(("http://", "https://", "/")):
        return cleaned
    base_url = settings.supabase_url.strip().rstrip("/")
    if not base_url:
        return cleaned
    return f"{base_url}/storage/v1/object/public/{cleaned.lstrip('/')}"


_resolve_cover_image_url = resolve_cover_image_url


@dataclass
class IngredientRecord:
    id: str
    slug: str
    name_vi: str
    category: IngredientCategory
    is_active: bool = True
    fdc_id: str | None = None
    aliases: list[str] = field(default_factory=list)
    allergen_ids: list[str] = field(default_factory=list)

    def to_schema(self) -> Ingredient:
        return Ingredient(
            id=self.id,
            slug=self.slug,
            name_vi=self.name_vi,
            category=self.category,
            is_active=self.is_active,
        )


@dataclass
class RecipeIngredientRecord:
    ingredient_id: str
    name_vi: str
    category: IngredientCategory
    is_required: bool
    role: str = "core"
    dish_role: str = "main"
    weight: float = 4.0
    grams: float | None = None
    display_quantity: str | None = None
    sort_order: int = 0

    def to_view(
        self,
        base_servings: int = 2,
        target_servings: int | None = None,
    ) -> RecipeIngredientView:
        eff_servings = base_servings if target_servings is None else target_servings
        scaled_grams = (
            scale_portion_grams(self.grams, base_servings, eff_servings)
            if self.grams is not None and self.grams > 0 and base_servings > 0 and eff_servings > 0
            else None
        )
        return RecipeIngredientView(
            ingredient_id=self.ingredient_id,
            name_vi=self.name_vi,
            category=self.category,
            is_required=self.is_required,
            grams=scaled_grams,
            display_quantity=self.display_quantity,
            scaled_display_quantity=scale_display_quantity(
                self.display_quantity, base_servings, eff_servings
            ),
            scaling_hint_vi=build_spice_scaling_hint(
                self.grams, self.category, self.role, base_servings, eff_servings
            ),
            sort_order=self.sort_order,
        )


@dataclass
class RecipeStepRecord:
    step_no: int
    instruction: str
    estimated_minutes: int | None = None

    def to_view(self) -> RecipeStepView:
        return RecipeStepView(
            step_no=self.step_no,
            instruction=self.instruction,
            estimated_minutes=self.estimated_minutes,
        )


@dataclass
class NutritionEvidenceRecord:
    tag_id: str
    tag_code: str
    tag_name_vi: str
    tag_description: str
    tag_is_active: bool
    source_urls: list[str]
    note: str | None = None

    def to_view(self) -> NutritionEvidence:
        return NutritionEvidence(
            tag=NutritionTag(
                id=self.tag_id,
                code=self.tag_code,
                name_vi=self.tag_name_vi,
                description=self.tag_description,
                is_active=self.tag_is_active,
            ),
            source_urls=self.source_urls,
            note=self.note,
        )


@dataclass
class RecipeRecord:
    id: str
    slug: str
    name_vi: str
    cuisine_code: CuisineCode
    prep_minutes: int
    cook_minutes: int
    status: str = "published"
    description: str | None = None
    country_code: str | None = None
    cooking_method: str | None = None
    required_equipment: list[str] = field(default_factory=list)
    base_servings: int = 2
    quality_score: float = 1.0
    cover_image_url: str | None = None
    source_name: str | None = None
    source_url: str | None = None
    content_license: str | None = None
    ingredients: list[RecipeIngredientRecord] = field(default_factory=list)
    steps: list[RecipeStepRecord] = field(default_factory=list)
    nutrition_evidence: list[NutritionEvidenceRecord] = field(default_factory=list)
    allergen_ids: list[str] = field(default_factory=list)
    author_id: str = DEFAULT_ADMIN_ID
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    @property
    def total_minutes(self) -> int:
        return self.prep_minutes + self.cook_minutes

    @property
    def total_hours(self) -> float:
        return float(max(1, self.total_minutes)) / 60.0

    def to_summary(self) -> RecipeSummary:
        return RecipeSummary(
            id=self.id,
            slug=self.slug,
            name_vi=self.name_vi,
            cuisine_code=self.cuisine_code,
            prep_minutes=self.prep_minutes,
            cook_minutes=self.cook_minutes,
            total_minutes=self.total_minutes,
            cover_image_url=self.cover_image_url,
        )

    def to_detail(
        self,
        servings: int | None = None,
        nutrient_map: dict[str, IngredientNutrient100g] | None = None,
    ) -> RecipeDetail:
        base_srv = max(1, int(self.base_servings or 2))
        eff_srv = base_srv if servings is None else int(servings)
        usda_est = None
        if nutrient_map is not None:
            usda_est = estimate_usda_nutrition(
                ingredients=[
                    PortionIngredientInput(
                        ingredient_id=ing.ingredient_id,
                        is_required=ing.is_required,
                        base_grams=ing.grams,
                        name_vi=ing.name_vi,
                    )
                    for ing in self.ingredients
                ],
                nutrient_map=nutrient_map,
                base_servings=base_srv,
                target_servings=eff_srv,
            )
        return RecipeDetail(
            id=self.id,
            slug=self.slug,
            name_vi=self.name_vi,
            cuisine_code=self.cuisine_code,
            prep_minutes=self.prep_minutes,
            cook_minutes=self.cook_minutes,
            total_minutes=self.total_minutes,
            cover_image_url=self.cover_image_url,
            description=self.description,
            country_code=self.country_code,
            base_servings=base_srv,
            servings=eff_srv,
            ingredients=[
                ing.to_view(base_servings=base_srv, target_servings=eff_srv)
                for ing in self.ingredients
            ],
            steps=[st.to_view() for st in self.steps],
            nutrition_evidence=[ne.to_view() for ne in self.nutrition_evidence],
            usda_nutrition=usda_est,
            source_name=self.source_name,
            source_url=self.source_url,
            content_license=self.content_license,
        )


@dataclass
class ScanSessionRecord:
    id: str
    user_id: str
    model_id: str
    ingredient_ids: list[str] = field(default_factory=list)
    detections: list[Any] = field(default_factory=list)
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class AILabelRecord:
    id: str
    model_id: str
    class_index: int
    class_name: str
    ingredient_id: str
    ingredient_name_vi: str
    category: IngredientCategory
    is_active: bool = True


@dataclass
class AIModelRecord:
    id: str
    version: str
    family: str
    dataset_version: str
    artifact_ref: str
    weights_sha256: str = MODEL_YOLO_V1_SHA256
    class_count: int = 20
    confidence_threshold: float = 0.25
    review_threshold: float = 0.80
    status: str = "active"
    labels_by_index: dict[int, AILabelRecord] = field(default_factory=dict)


_ARTIFACT_MANIFEST_CACHE: tuple[int, dict[str, Any] | None] = (-1, None)


def _overlay_expanded_artifact_labels(model: AIModelRecord) -> AIModelRecord:
    """Auto-expand active AIModelRecord labels (e.g. 20 -> 48 classes) when yolo_model_artifact.json is upgraded."""
    global _ARTIFACT_MANIFEST_CACHE
    manifest_path = Path(__file__).resolve().parents[2] / "configs" / "yolo_model_artifact.json"
    if not manifest_path.is_file():
        return model
    try:
        mtime_ns = manifest_path.stat().st_mtime_ns
        if _ARTIFACT_MANIFEST_CACHE[0] != mtime_ns:
            import json as _json

            _ARTIFACT_MANIFEST_CACHE = (
                mtime_ns,
                _json.loads(manifest_path.read_text(encoding="utf-8")),
            )
        manifest = _ARTIFACT_MANIFEST_CACHE[1]
        if not isinstance(manifest, dict):
            return model
        raw_labels = manifest.get("labels")
        m_nc = int(manifest.get("class_count") or 0)
        if not isinstance(raw_labels, list) or m_nc <= len(model.labels_by_index):
            return model

        expanded: dict[int, AILabelRecord] = {}
        for item in raw_labels:
            if not isinstance(item, dict):
                continue
            cidx = int(item["class_index"])
            existing = model.labels_by_index.get(cidx)
            expanded[cidx] = AILabelRecord(
                id=existing.id if existing is not None else f"55555555-5555-4555-8555-5555555557{cidx:02d}",
                model_id=model.id,
                class_index=cidx,
                class_name=str(item["class_name"]),
                ingredient_id=str(item["ingredient_id"]),
                ingredient_name_vi=str(item["name_vi"]),
                category=item.get("category", "other"),  # type: ignore[arg-type]
                is_active=True,
            )
        return AIModelRecord(
            id=model.id,
            version=str(manifest.get("version") or model.version),
            family=str(manifest.get("family") or model.family),
            dataset_version=str(manifest.get("dataset_version") or model.dataset_version),
            artifact_ref=str(manifest.get("artifact_ref") or model.artifact_ref),
            weights_sha256=str(manifest.get("weights_sha256") or model.weights_sha256),
            class_count=m_nc,
            confidence_threshold=model.confidence_threshold,
            review_threshold=model.review_threshold,
            status=model.status,
            labels_by_index=expanded,
        )
    except Exception:
        return model


@dataclass
class UserPreferencesRecord:
    user_id: str
    allergic_ingredient_ids: list[str] = field(default_factory=list)
    kitchen_spice_ids: list[str] = field(default_factory=list)
    favorite_ingredient_ids: list[str] = field(default_factory=list)
    excluded_allergen_ids: list[str] = field(default_factory=list)
    available_equipment: list[str] | None = None
    updated_at: datetime | None = None


class CatalogRepository(Protocol):
    # CONFLICT-RESOLVED: Unify Stage 1..3 repository protocol (PR #12 preferences + Stage 3 AI models/scan sessions).
    """Repository interface for Stage 1..3 Catalog, Recipes, Reasoning, Preferences, AI Models, and Scan Sessions."""

    def check_health(self) -> bool: ...

    def list_active_ingredients(
        self,
        q: str | None = None,
        category: str | None = None,
        exclude_pantry: bool = False,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[IngredientRecord], int]: ...

    def get_ingredients_by_ids(self, ingredient_ids: list[str]) -> dict[str, IngredientRecord]: ...

    def get_active_pantry_ingredients(self) -> dict[str, IngredientRecord]: ...

    def list_published_recipes(
        self,
        q: str | None = None,
        cuisine_code: str | None = None,
        max_total_minutes: int | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[RecipeRecord], int]: ...

    def get_published_recipe_by_id(self, recipe_id: str) -> RecipeRecord | None: ...

    def get_all_published_recipes(self) -> list[RecipeRecord]: ...

    # CONFLICT-RESOLVED: Retain both PR #12 user_preferences methods and Stage 3 AI model/scan session methods.
    def get_user_preferences(self, user_id: str) -> UserPreferencesRecord | None: ...

    def upsert_user_preferences(self, prefs: UserPreferencesRecord) -> UserPreferencesRecord: ...

    def get_active_ai_model(self) -> AIModelRecord | None: ...

    def create_scan_session(
        self,
        user_id: str,
        model_id: str,
        detections: list[dict[str, Any]] | None = None,
        ingredient_ids: list[str] | None = None,
    ) -> ScanSessionRecord: ...

    def verify_and_sync_scan_ingredients(
        self,
        scan_id: str,
        user_id: str | None,
        ingredient_ids: list[str],
    ) -> bool: ...

    def get_profile_role(self, user_id: str) -> str | None: ...

    def list_active_nutrition_tags(self) -> list[NutritionTag]: ...

    def get_ingredient_nutrients_by_ids(
        self, ingredient_ids: list[str]
    ) -> dict[str, IngredientNutrient100g]: ...


class InMemoryCatalogRepository(InMemoryAdminMixin, InMemoryUserMixin):
    """In-memory store pre-populated with canonical baseline fixtures for testing & dev fallback."""

    def __init__(
        self,
        ingredients: list[IngredientRecord] | None = None,
        recipes: list[RecipeRecord] | None = None,
        scan_sessions: list[ScanSessionRecord] | None = None,
        # CONFLICT-RESOLVED: Support both user_preferences (PR #12) and active_ai_model (Stage 3) in InMemoryCatalogRepository.
        user_preferences: list[UserPreferencesRecord] | None = None,
        active_ai_model: AIModelRecord | None = ...,  # type: ignore[assignment]
    ) -> None:
        seed_ings = build_default_seed_ingredients() if ingredients is None else ingredients
        seed_recs = build_default_seed_recipes() if recipes is None else recipes
        self._ingredients: dict[str, IngredientRecord] = {ing.id: ing for ing in seed_ings}
        self._recipes: dict[str, RecipeRecord] = {rec.id: rec for rec in seed_recs}
        self._scan_sessions: dict[str, ScanSessionRecord] = {
            ss.id: ss for ss in (scan_sessions or [])
        }
        self._user_preferences: dict[str, UserPreferencesRecord] = {
            up.user_id: up for up in (user_preferences or [])
        }
        self._init_admin_state()
        self._init_user_state()
        self._active_ai_model: AIModelRecord | None = (
            build_default_seed_ai_model()
            if active_ai_model is ...
            else active_ai_model
        )
        if self._active_ai_model is not None:
            self._sync_active_ai_model_to_admin(self._active_ai_model)
        self._personalization_engine: Any = None

    @property
    def personalization_engine(self) -> Any:
        if self._personalization_engine is None:
            from app.intelligence.personalization import (
                InMemoryPersonalizationRepository,
                PersonalizationEngine,
            )

            self._personalization_engine = PersonalizationEngine(
                repository=InMemoryPersonalizationRepository()
            )
        return self._personalization_engine

    def set_personalization_engine(self, engine: Any) -> None:
        self._personalization_engine = engine

    def get_user_preferences(self, user_id: str) -> UserPreferencesRecord | None:
        return self._user_preferences.get(user_id)

    def upsert_user_preferences(self, prefs: UserPreferencesRecord) -> UserPreferencesRecord:
        stored = UserPreferencesRecord(
            user_id=prefs.user_id,
            allergic_ingredient_ids=list(prefs.allergic_ingredient_ids),
            kitchen_spice_ids=list(prefs.kitchen_spice_ids),
            favorite_ingredient_ids=list(prefs.favorite_ingredient_ids),
            excluded_allergen_ids=list(prefs.excluded_allergen_ids),
            available_equipment=list(prefs.available_equipment)
            if prefs.available_equipment is not None
            else None,
            updated_at=prefs.updated_at or datetime.now(timezone.utc),
        )
        self._user_preferences[prefs.user_id] = stored
        return stored

    def get_active_ai_model(self) -> AIModelRecord | None:
        if self._active_ai_model is None or self._active_ai_model.status != "active":
            return None
        return _overlay_expanded_artifact_labels(self._active_ai_model)

    def set_active_ai_model(self, model: AIModelRecord | None) -> None:
        self._active_ai_model = model
        if model is None:
            for m in self._ai_models.values():
                if m.status == "active":
                    m.status = "archived"
        else:
            self._sync_active_ai_model_to_admin(model)

    def register_scan_session(self, scan_session: ScanSessionRecord) -> None:
        self._scan_sessions[scan_session.id] = scan_session

    def create_scan_session(
        self,
        user_id: str,
        model_id: str,
        detections: list[dict[str, Any]] | None = None,
        ingredient_ids: list[str] | None = None,
    ) -> ScanSessionRecord:
        record = ScanSessionRecord(
            id=str(uuid4()),
            user_id=user_id,
            model_id=model_id,
            ingredient_ids=list(ingredient_ids or []),
            detections=list(detections or []),
        )
        self._scan_sessions[record.id] = record
        return record

    def get_scan_session(self, scan_id: str) -> ScanSessionRecord | None:
        return self._scan_sessions.get(scan_id)

    def verify_and_sync_scan_ingredients(
        self,
        scan_id: str,
        user_id: str | None,
        ingredient_ids: list[str],
    ) -> bool:
        if not user_id:
            return False
        session = self._scan_sessions.get(scan_id)
        if session is None or session.user_id != user_id:
            return False
        session.ingredient_ids = list(ingredient_ids)
        return True

    def check_health(self) -> bool:
        return True

    def list_active_ingredients(
        self,
        q: str | None = None,
        category: str | None = None,
        exclude_pantry: bool = False,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[IngredientRecord], int]:
        candidates = [ing for ing in self._ingredients.values() if ing.is_active]
        if category:
            candidates = [ing for ing in candidates if ing.category == category]
        if exclude_pantry:
            candidates = [ing for ing in candidates if ing.category != "pantry"]

        if q and q.strip():
            ranked = rank_ingredient_candidates(
                query=q,
                items=candidates,
                threshold=settings.trgm_similarity_threshold,
            )
            candidates = [item for item, _tier, _score in ranked]
        else:
            candidates.sort(key=lambda x: (x.slug, x.id))

        total = len(candidates)
        return candidates[offset : offset + limit], total

    def get_ingredients_by_ids(self, ingredient_ids: list[str]) -> dict[str, IngredientRecord]:
        return {
            iid: self._ingredients[iid]
            for iid in ingredient_ids
            if iid in self._ingredients
        }

    def get_active_pantry_ingredients(self) -> dict[str, IngredientRecord]:
        return {
            ing.id: ing
            for ing in self._ingredients.values()
            if ing.is_active and ing.category == "pantry"
        }

    # THUẬT TOÁN: Tìm kiếm Công thức Xuất bản Theo Tên Món, Slug & Nguyên liệu/Từ đồng nghĩa (`TP 13`)
    # Cơ chế: So khớp `norm_vi(q)` (kèm khử lỗi Telex) trên tên công thức, slug, tên nguyên liệu thành phần
    #         và các từ đồng nghĩa vùng miền của nguyên liệu (vd: `đậu phụ` tìm ra món chứa `Đậu hũ`).
    # Độ phức tạp: Time O(R * I_r), Space O(R).
    def list_published_recipes(
        self,
        q: str | None = None,
        cuisine_code: str | None = None,
        max_total_minutes: int | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[RecipeRecord], int]:
        from app.services.vietnamese_search import normalize_telex_typos

        items = [r for r in self._recipes.values() if r.status == "published"]
        if cuisine_code:
            items = [r for r in items if r.cuisine_code == cuisine_code]
        if max_total_minutes is not None:
            items = [r for r in items if r.total_minutes <= max_total_minutes]
        if q and q.strip():
            nq = norm_vi(q)
            tq = normalize_telex_typos(q)

            def _matches_recipe(rec: RecipeRecord) -> bool:
                name_n = norm_vi(rec.name_vi)
                if nq in name_n or nq in rec.slug.lower() or (tq and tq in name_n):
                    return True
                for ri in rec.ingredients:
                    ing_n = norm_vi(ri.name_vi)
                    if nq in ing_n or (tq and tq in ing_n):
                        return True
                    ing_rec = self._ingredients.get(ri.ingredient_id)
                    if ing_rec is not None:
                        for al in ing_rec.aliases:
                            al_n = norm_vi(al)
                            if nq in al_n or (tq and tq in al_n):
                                return True
                return False

            items = [r for r in items if _matches_recipe(r)]
        items.sort(key=lambda r: (r.total_minutes, r.id))
        total = len(items)
        return items[offset : offset + limit], total

    def get_published_recipe_by_id(self, recipe_id: str) -> RecipeRecord | None:
        rec = self._recipes.get(recipe_id)
        if not rec or rec.status != "published":
            return None
        return rec

    def get_all_published_recipes(self) -> list[RecipeRecord]:
        return [r for r in self._recipes.values() if r.status == "published"]


def _row_to_ingredient(row: dict[str, Any]) -> IngredientRecord:
    """Convert a PostgreSQL dict row into a typed IngredientRecord."""
    return IngredientRecord(
        id=row["id"],
        slug=row["slug"],
        name_vi=row["name_vi"],
        category=row["category"],
        is_active=bool(row["is_active"]),
        fdc_id=row.get("fdc_id"),
        aliases=list(row.get("aliases") or []),
    )


class _PostgresPersonalizationRepository:
    """PostgreSQL-backed `UserPersonalizationRepository` reading/writing `public.user_preferences`."""

    # THUẬT TOÁN: Kho Lưu trữ Trọng số Hồi quy Logistic (`TP 08`) trên PostgreSQL (`user_preferences`)
    # Cơ chế: Đồng bộ cột `lr_weights`, `feedback_count`, `lr_model_version` theo từng `user_id` UUID
    #         với cơ chế UPSERT idempotent và giữ cache `recipe_feedback_timestamps` chống phát lại `ADR-012`.
    # Complexity: Time O(1) mỗi truy vấn khóa chính `user_id`, Space O(U * R_feedback) cho bộ nhớ đệm mốc thời gian.
    def __init__(self, connect_fn: Any) -> None:
        self._connect = connect_fn
        self._timestamps_by_user: dict[Any, dict[str, str]] = {}

    def get_user_model_state(self, user_id: Any) -> Any:
        from app.intelligence.personalization.config import _ensure_uuid
        from app.intelligence.personalization.constants import (
            FEATURE_SCHEMA_VERSION,
            _DISABLED_MODEL_SENTINEL,
        )
        from app.intelligence.personalization.models import UserModelState

        uid = _ensure_uuid(user_id, field_name="user_id")
        persisted_ts: dict[str, str] = {}
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT lr_weights, feedback_count, lr_model_version, updated_at
                FROM public.user_preferences
                WHERE user_id = %s::uuid
                """,
                (str(uid),),
            )
            row = cur.fetchone()
            # Hydrate ADR-012 per-recipe latest feedback timestamps from DB so replay protection survives restarts
            if row and hasattr(cur, "fetchall"):
                try:
                    cur.execute(
                        """
                        SELECT recipe_id::text AS recipe_id, MAX(updated_at) AS latest_at
                        FROM public.recommendation_feedback
                        WHERE user_id = %s::uuid
                        GROUP BY recipe_id
                        """,
                        (str(uid),),
                    )
                    for ts_row in cur.fetchall() or []:
                        if isinstance(ts_row, dict) and ts_row.get("recipe_id") and ts_row.get("latest_at"):
                            val = ts_row["latest_at"]
                            persisted_ts[str(ts_row["recipe_id"])] = (
                                val.isoformat() if hasattr(val, "isoformat") else str(val)
                            )
                except Exception:
                    logger.debug("Optional timestamp hydration skipped for user state.", exc_info=True)
        if not row:
            return None

        raw_version: str | None = row.get("lr_model_version")
        raw_weights = row.get("lr_weights")
        is_enabled = raw_version != _DISABLED_MODEL_SENTINEL
        theta_tuple: tuple[float, ...] | None = None
        schema_ver: str | None = None
        if isinstance(raw_weights, list) and len(raw_weights) > 0:
            theta_tuple = tuple(float(v) for v in raw_weights)
            schema_ver = FEATURE_SCHEMA_VERSION

        merged_ts = {**persisted_ts, **self._timestamps_by_user.get(uid, {})}
        return UserModelState(
            user_id=uid,
            theta_user=theta_tuple,
            feedback_count=int(row.get("feedback_count") or 0),
            model_version=None if raw_version == _DISABLED_MODEL_SENTINEL else raw_version,
            schema_version=schema_ver,
            personalization_enabled=is_enabled,
            recipe_feedback_timestamps=merged_ts,
            updated_at=row.get("updated_at"),
        )

    def save_user_model_state(self, state: Any) -> Any:
        from psycopg.types.json import Jsonb

        from app.intelligence.personalization.config import _ensure_uuid
        from app.intelligence.personalization.constants import (
            DEFAULT_PERSONALIZATION_MODEL_VERSION,
            _DISABLED_MODEL_SENTINEL,
        )
        from app.intelligence.personalization.models import UserModelState

        uid = _ensure_uuid(state.user_id, field_name="state.user_id")
        version_tag = (
            _DISABLED_MODEL_SENTINEL
            if not state.personalization_enabled
            else (state.model_version or DEFAULT_PERSONALIZATION_MODEL_VERSION)
        )
        weights_payload = list(state.theta_user) if state.theta_user is not None else []
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.user_preferences (
                    user_id, lr_weights, feedback_count, lr_model_version
                )
                VALUES (%s::uuid, %s, %s, %s)
                ON CONFLICT (user_id) DO UPDATE
                SET lr_weights = EXCLUDED.lr_weights,
                    feedback_count = EXCLUDED.feedback_count,
                    lr_model_version = EXCLUDED.lr_model_version,
                    updated_at = now()
                RETURNING updated_at
                """,
                (str(uid), Jsonb(weights_payload), int(state.feedback_count), version_tag),
            )
            ret = cur.fetchone()
            conn.commit()
        self._timestamps_by_user[uid] = dict(state.recipe_feedback_timestamps)
        return UserModelState(
            user_id=uid,
            theta_user=tuple(weights_payload) if weights_payload else None,
            feedback_count=int(state.feedback_count),
            model_version=None if not state.personalization_enabled else version_tag,
            schema_version=state.schema_version if weights_payload else None,
            personalization_enabled=state.personalization_enabled,
            recipe_feedback_timestamps=dict(state.recipe_feedback_timestamps),
            updated_at=ret["updated_at"] if ret else datetime.now(timezone.utc),
        )

    def reset_user_model_state(
        self,
        user_id: Any,
        *,
        disable_personalization: bool = False,
    ) -> Any:
        from psycopg.types.json import Jsonb

        from app.intelligence.personalization.config import _ensure_uuid
        from app.intelligence.personalization.constants import (
            DEFAULT_PERSONALIZATION_MODEL_VERSION,
            _DISABLED_MODEL_SENTINEL,
        )
        from app.intelligence.personalization.models import UserModelState

        uid = _ensure_uuid(user_id, field_name="user_id")
        version_tag = (
            _DISABLED_MODEL_SENTINEL
            if disable_personalization
            else DEFAULT_PERSONALIZATION_MODEL_VERSION
        )
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.user_preferences (
                    user_id, lr_weights, feedback_count, lr_model_version
                )
                VALUES (%s::uuid, %s, 0, %s)
                ON CONFLICT (user_id) DO UPDATE
                SET lr_weights = EXCLUDED.lr_weights,
                    feedback_count = 0,
                    lr_model_version = EXCLUDED.lr_model_version,
                    updated_at = now()
                RETURNING updated_at
                """,
                (str(uid), Jsonb([]), version_tag),
            )
            ret = cur.fetchone()
            conn.commit()
        self._timestamps_by_user[uid] = {}
        return UserModelState(
            user_id=uid,
            theta_user=None,
            feedback_count=0,
            model_version=None,
            schema_version=None,
            personalization_enabled=not disable_personalization,
            recipe_feedback_timestamps={},
            updated_at=ret["updated_at"] if ret else datetime.now(timezone.utc),
        )


class PostgresCatalogRepository(PostgresAdminMixin, PostgresUserMixin):
    """PostgreSQL repository executing queries against Supabase PostgreSQL >= 15."""

    def __init__(self, dsn: str, *, use_pool: bool = True) -> None:
        self._dsn = sanitize_psycopg_dsn(dsn)
        self._use_pool = use_pool
        self._pool: Any = None
        self._personalization_engine: Any = None

    @property
    def personalization_engine(self) -> Any:
        if self._personalization_engine is None:
            from app.intelligence.personalization import PersonalizationEngine

            self._personalization_engine = PersonalizationEngine(
                repository=_PostgresPersonalizationRepository(self._connect)
            )
        return self._personalization_engine

    def set_personalization_engine(self, engine: Any) -> None:
        self._personalization_engine = engine

    def _get_or_create_pool(self) -> Any:
        if not self._use_pool or not self._dsn:
            return None
        if self._pool is not None:
            return self._pool
        try:
            from psycopg.rows import dict_row
            from psycopg_pool import ConnectionPool

            # prepare_threshold=None ensures full compatibility with Supabase PgBouncer transaction pooler (port 6543)
            self._pool = ConnectionPool(
                conninfo=self._dsn,
                min_size=1,
                max_size=10,
                open=True,
                kwargs={"row_factory": dict_row, "prepare_threshold": None},
            )
            return self._pool
        except Exception:
            logger.warning(
                "PostgreSQL ConnectionPool initialization failed; falling back to per-request connection.",
                exc_info=True,
            )
            self._pool = None
            return None

    def close(self) -> None:
        """Close the underlying connection pool cleanly if active."""
        if self._pool is not None:
            try:
                self._pool.close()
            except Exception:
                logger.warning("Error closing PostgreSQL ConnectionPool.", exc_info=True)
            self._pool = None

    def _connect(self):
        pool = self._get_or_create_pool()
        if pool is not None:
            return pool.connection()

        import psycopg
        from psycopg.rows import dict_row

        # prepare_threshold=None ensures full compatibility with Supabase PgBouncer transaction pooler (port 6543)
        return psycopg.connect(self._dsn, row_factory=dict_row, prepare_threshold=None)

    def check_health(self) -> bool:
        try:
            with self._connect() as conn, conn.cursor() as cur:
                cur.execute("SELECT 1 AS ok")
                row = cur.fetchone()
                return bool(row and row["ok"] == 1)
        except Exception:
            return False

    def list_active_ingredients(
        self,
        q: str | None = None,
        category: str | None = None,
        exclude_pantry: bool = False,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[IngredientRecord], int]:
        where_clauses = ["i.is_active = true"]
        named_params: dict[str, Any] = {
            "limit": limit,
            "offset": offset,
        }

        if category:
            where_clauses.append("i.category = %(category)s")
            named_params["category"] = category
        if exclude_pantry:
            where_clauses.append("i.category <> 'pantry'")

        where_sql = " AND ".join(where_clauses)

        with self._connect() as conn, conn.cursor() as cur:
            if q and q.strip():
                from app.services.vietnamese_search import normalize_telex_typos

                nq = norm_vi(q)
                tq = normalize_telex_typos(q) or nq
                is_short = len(nq) <= 3
                eff_thr = max(float(settings.trgm_similarity_threshold), 0.45) if is_short else float(settings.trgm_similarity_threshold)
                named_params.update(
                    {
                        "q_raw": q.strip(),
                        "slug_lc": q.strip().lower(),
                        "nq": nq,
                        "tq": tq,
                        "like_nq": f"%{nq}%",
                        "thr": eff_thr,
                    }
                )
                # THUẬT TOÁN: Truy vấn Tìm kiếm Nguyên liệu Kích hoạt 100% BitmapOr GIN/B-Tree Index (`TP 13`)
                # Cơ chế: Thiết lập `pg_trgm.similarity_threshold` cục bộ theo giao dịch; mọi nhánh OR trong CTE
                #         đều khớp trực tiếp trên cột/biểu thức đã đánh chỉ mục (`i.slug`, `public.norm_vi(i.name_vi)`,
                #         `a.normalized_alias`) không bọc `lower()`/`COALESCE()` để PostgreSQL kích hoạt BitmapOr Index Scan.
                # Độ phức tạp: Time O(log N + K_matches), Space O(K_matches).
                cur.execute("SELECT set_config('pg_trgm.similarity_threshold', %(thr)s::text, true)", {"thr": eff_thr})
                ing_like_branch = (
                    "OR public.norm_vi(i.name_vi) LIKE %(like_nq)s" if len(nq) >= 3 else ""
                )
                alias_like_branch = (
                    "OR a.normalized_alias LIKE %(like_nq)s" if len(nq) >= 3 else ""
                )
                sql = f"""
                    WITH candidate_ids AS (
                        SELECT i.id
                        FROM public.ingredients i
                        WHERE {where_sql}
                          AND (
                              i.slug = %(slug_lc)s
                              OR public.norm_vi(i.name_vi) = %(nq)s
                              OR public.norm_vi(i.name_vi) %% %(nq)s
                              OR public.norm_vi(i.name_vi) %% %(tq)s
                              {ing_like_branch}
                          )
                        UNION
                        SELECT a.ingredient_id AS id
                        FROM public.ingredient_aliases a
                        JOIN public.ingredients i ON i.id = a.ingredient_id
                        WHERE {where_sql}
                          AND (
                              a.normalized_alias = %(nq)s
                              OR a.normalized_alias %% %(nq)s
                              OR a.normalized_alias %% %(tq)s
                              {alias_like_branch}
                          )
                    ),
                    matched AS (
                        SELECT
                            i.id::text AS id,
                            i.slug,
                            i.name_vi,
                            i.category,
                            i.is_active,
                            i.fdc_id,
                            COALESCE(array_agg(DISTINCT a.alias) FILTER (WHERE a.alias IS NOT NULL), '{{}}'::text[]) AS aliases,
                            MIN(
                                CASE
                                    WHEN lower(i.slug) = lower(%(q_raw)s)
                                         OR lower(i.name_vi) = lower(%(q_raw)s)
                                         OR lower(a.alias) = lower(%(q_raw)s) THEN 1
                                    WHEN public.norm_vi(i.name_vi) = %(nq)s
                                         OR a.normalized_alias = %(nq)s THEN 2
                                    WHEN public.norm_vi(i.name_vi) %% %(nq)s
                                         OR a.normalized_alias %% %(nq)s
                                         OR public.norm_vi(i.name_vi) LIKE %(like_nq)s
                                         OR a.normalized_alias LIKE %(like_nq)s THEN 3
                                    ELSE 4
                                END
                            ) AS match_tier,
                            GREATEST(
                                similarity(public.norm_vi(i.name_vi), %(nq)s),
                                similarity(public.norm_vi(i.name_vi), %(tq)s),
                                COALESCE(MAX(GREATEST(similarity(a.normalized_alias, %(nq)s), similarity(a.normalized_alias, %(tq)s))), 0.0)
                            ) AS sim_score
                        FROM candidate_ids c
                        JOIN public.ingredients i ON i.id = c.id
                        LEFT JOIN public.ingredient_aliases a ON a.ingredient_id = i.id
                        GROUP BY i.id, i.slug, i.name_vi, i.category, i.is_active, i.fdc_id
                    )
                    SELECT *, COUNT(*) OVER() AS total_count
                    FROM matched
                    ORDER BY match_tier ASC, sim_score DESC, slug ASC
                    LIMIT %(limit)s OFFSET %(offset)s
                """
                cur.execute(sql, named_params)
                rows = cur.fetchall()
            else:
                sql = f"""
                    SELECT
                        i.id::text AS id,
                        i.slug,
                        i.name_vi,
                        i.category,
                        i.is_active,
                        i.fdc_id,
                        COALESCE(
                            ARRAY(
                                SELECT ia.alias
                                FROM public.ingredient_aliases ia
                                WHERE ia.ingredient_id = i.id
                                ORDER BY ia.alias ASC
                            ),
                            '{{}}'::text[]
                        ) AS aliases,
                        COUNT(*) OVER() AS total_count
                    FROM public.ingredients i
                    WHERE {where_sql}
                    ORDER BY i.slug ASC, i.id ASC
                    LIMIT %(limit)s OFFSET %(offset)s
                """
                cur.execute(sql, named_params)
                rows = cur.fetchall()

        total = int(rows[0]["total_count"]) if rows else 0
        return [_row_to_ingredient(r) for r in rows], total

    def get_ingredients_by_ids(self, ingredient_ids: list[str]) -> dict[str, IngredientRecord]:
        if not ingredient_ids:
            return {}
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, slug, name_vi, category, is_active, fdc_id
                FROM public.ingredients
                WHERE id::text = ANY(%s)
                """,
                (ingredient_ids,),
            )
            rows = cur.fetchall()
        return {r["id"]: _row_to_ingredient(r) for r in rows}

    def get_active_pantry_ingredients(self) -> dict[str, IngredientRecord]:
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, slug, name_vi, category, is_active, fdc_id
                FROM public.ingredients
                WHERE is_active = true AND category = 'pantry'
                """
            )
            rows = cur.fetchall()
        return {r["id"]: _row_to_ingredient(r) for r in rows}

    def list_published_recipes(
        self,
        q: str | None = None,
        cuisine_code: str | None = None,
        max_total_minutes: int | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[RecipeRecord], int]:
        where_clauses = ["r.status = 'published'"]
        params: list[Any] = []
        if cuisine_code:
            where_clauses.append("r.cuisine_code = %s")
            params.append(cuisine_code)
        if max_total_minutes is not None:
            where_clauses.append("(r.prep_minutes + r.cook_minutes) <= %s")
            params.append(max_total_minutes)
        if q and q.strip():
            from app.services.vietnamese_search import normalize_telex_typos

            nq = norm_vi(q)
            tq = normalize_telex_typos(q) or nq
            where_clauses.append(
                "("
                "public.norm_vi(r.name_vi) LIKE '%%' || %s || '%%' "
                "OR public.norm_vi(r.name_vi) LIKE '%%' || %s || '%%' "
                "OR public.norm_vi(r.name_vi) %% %s "
                "OR public.norm_vi(r.name_vi) %% %s "
                "OR EXISTS ("
                "  SELECT 1 FROM public.recipe_ingredients ri "
                "  JOIN public.ingredients i ON i.id = ri.ingredient_id "
                "  LEFT JOIN public.ingredient_aliases a ON a.ingredient_id = i.id "
                "  WHERE ri.recipe_id = r.id AND ("
                "    public.norm_vi(i.name_vi) LIKE '%%' || %s || '%%' "
                "    OR public.norm_vi(i.name_vi) LIKE '%%' || %s || '%%' "
                "    OR a.normalized_alias LIKE '%%' || %s || '%%' "
                "    OR a.normalized_alias LIKE '%%' || %s || '%%'"
                "  )"
                ")"
                ")"
            )
            params.extend([nq, tq, nq, tq, nq, tq, nq, tq])

        where_sql = " AND ".join(where_clauses)
        with self._connect() as conn, conn.cursor() as cur:
            if q and q.strip():
                cur.execute(
                    "SELECT set_config('pg_trgm.similarity_threshold', %s::text, true)",
                    (float(settings.trgm_similarity_threshold),),
                )
            cur.execute(
                f"""
                SELECT
                    r.id::text AS id,
                    r.slug,
                    r.name_vi,
                    r.cuisine_code,
                    r.prep_minutes,
                    r.cook_minutes,
                    r.cover_image_path,
                    COUNT(*) OVER() AS total_count
                FROM public.recipes r
                WHERE {where_sql}
                ORDER BY (r.prep_minutes + r.cook_minutes) ASC, r.id ASC
                LIMIT %s OFFSET %s
                """,
                [*params, limit, offset],
            )
            rows = cur.fetchall()

        total = int(rows[0]["total_count"]) if rows else 0
        items = [
            RecipeRecord(
                id=r["id"],
                slug=r["slug"],
                name_vi=r["name_vi"],
                cuisine_code=r["cuisine_code"],
                prep_minutes=int(r["prep_minutes"]),
                cook_minutes=int(r["cook_minutes"]),
                cover_image_url=resolve_cover_image_url(r.get("cover_image_path")),
            )
            for r in rows
        ]
        return items, total

    def get_published_recipe_by_id(self, recipe_id: str) -> RecipeRecord | None:
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    r.id::text AS id,
                    r.slug,
                    r.name_vi,
                    r.description,
                    r.cuisine_code,
                    r.country_code,
                    r.cooking_method,
                    r.required_equipment,
                    r.base_servings,
                    r.prep_minutes,
                    r.cook_minutes,
                    r.quality_score,
                    r.cover_image_path,
                    r.source_name,
                    r.source_url,
                    r.content_license,
                    r.status
                FROM public.recipes r
                WHERE r.id::text = %s AND r.status = 'published'
                """,
                (recipe_id,),
            )
            r = cur.fetchone()
            if not r:
                return None

            cur.execute(
                """
                SELECT
                    ri.ingredient_id::text AS ingredient_id,
                    i.name_vi,
                    i.category,
                    ri.is_required,
                    ri.role,
                    ri.dish_role,
                    ri.weight::float AS weight,
                    ri.grams::float AS grams,
                    ri.display_quantity,
                    ri.sort_order
                FROM public.recipe_ingredients ri
                JOIN public.ingredients i ON i.id = ri.ingredient_id
                WHERE ri.recipe_id::text = %s
                ORDER BY ri.sort_order ASC, i.name_vi ASC
                """,
                (recipe_id,),
            )
            ing_rows = cur.fetchall()

            cur.execute(
                """
                SELECT step_no, instruction, estimated_minutes
                FROM public.recipe_steps
                WHERE recipe_id::text = %s
                ORDER BY step_no ASC
                """,
                (recipe_id,),
            )
            step_rows = cur.fetchall()

            cur.execute(
                """
                SELECT
                    nt.id::text AS tag_id,
                    nt.code,
                    nt.name_vi,
                    nt.description,
                    nt.is_active,
                    array_agg(DISTINCT intag.source_url) AS source_urls,
                    MAX(intag.note) AS note
                FROM public.recipe_ingredients ri
                JOIN public.ingredient_nutrition_tags intag ON intag.ingredient_id = ri.ingredient_id
                JOIN public.nutrition_tags nt ON nt.id = intag.nutrition_tag_id
                WHERE ri.recipe_id::text = %s AND nt.is_active = true
                GROUP BY nt.id, nt.code, nt.name_vi, nt.description, nt.is_active
                ORDER BY nt.code ASC
                """,
                (recipe_id,),
            )
            nutr_rows = cur.fetchall()

            cur.execute(
                """
                SELECT allergen_code
                FROM public.recipe_allergens
                WHERE recipe_id::text = %s
                ORDER BY allergen_code ASC
                """,
                (recipe_id,),
            )
            allergen_rows = cur.fetchall()

        return RecipeRecord(
            id=r["id"],
            slug=r["slug"],
            name_vi=r["name_vi"],
            description=r.get("description"),
            cuisine_code=r["cuisine_code"],
            country_code=r.get("country_code"),
            cooking_method=r.get("cooking_method"),
            required_equipment=list(r.get("required_equipment") or []),
            base_servings=int(r.get("base_servings") or 2),
            prep_minutes=int(r["prep_minutes"]),
            cook_minutes=int(r["cook_minutes"]),
            quality_score=float(r.get("quality_score") or 1.0),
            cover_image_url=resolve_cover_image_url(r.get("cover_image_path")),
            source_name=r.get("source_name"),
            source_url=r.get("source_url"),
            content_license=r.get("content_license"),
            status=r["status"],
            allergen_ids=[ar["allergen_code"] for ar in allergen_rows],
            ingredients=[
                RecipeIngredientRecord(
                    ingredient_id=ir["ingredient_id"],
                    name_vi=ir["name_vi"],
                    category=ir["category"],
                    is_required=bool(ir["is_required"]),
                    role=ir["role"],
                    dish_role=ir.get("dish_role") or ("main" if ir["role"] in ("core", "primary") else "sub"),
                    weight=float(ir["weight"]),
                    grams=float(ir["grams"]) if ir.get("grams") is not None else None,
                    display_quantity=ir.get("display_quantity"),
                    sort_order=int(ir["sort_order"]),
                )
                for ir in ing_rows
            ],
            steps=[
                RecipeStepRecord(
                    step_no=int(sr["step_no"]),
                    instruction=sr["instruction"],
                    estimated_minutes=int(sr["estimated_minutes"]) if sr.get("estimated_minutes") is not None else None,
                )
                for sr in step_rows
            ],
            nutrition_evidence=[
                NutritionEvidenceRecord(
                    tag_id=nr["tag_id"],
                    tag_code=nr["code"],
                    tag_name_vi=nr["name_vi"],
                    tag_description=nr["description"],
                    tag_is_active=bool(nr["is_active"]),
                    source_urls=list(nr["source_urls"] or []),
                    note=nr.get("note"),
                )
                for nr in nutr_rows
            ],
        )

    # THUẬT TOÁN: Tải Hàng loạt Toàn bộ Công thức Xuất bản, Nguyên liệu, Dị ứng & Bước nấu (Zero N+1, `TP 03`, `TP 08`)
    # Cơ chế: Gom toàn bộ thành 4 câu truy vấn SQL dùng `= ANY(%s)` theo `recipe_ids` (gồm cả `recipe_steps`)
    #         để `len(rec.steps)` chính xác tuyệt đối khi tính đặc trưng độ khó cho mô hình cá nhân hóa LR.
    # Độ phức tạp: Time O(R + sum(I_r + S_r)), Space O(R + sum(I_r + S_r)).
    def get_all_published_recipes(self) -> list[RecipeRecord]:
        """Batch-fetch all published recipes, their ingredients, allergens, and steps in 4 SQL queries (zero N+1)."""
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    r.id::text AS id,
                    r.slug,
                    r.name_vi,
                    r.description,
                    r.cuisine_code,
                    r.country_code,
                    r.cooking_method,
                    r.required_equipment,
                    r.base_servings,
                    r.prep_minutes,
                    r.cook_minutes,
                    r.quality_score,
                    r.cover_image_path,
                    r.source_name,
                    r.source_url,
                    r.content_license,
                    r.status
                FROM public.recipes r
                WHERE r.status = 'published'
                ORDER BY (r.prep_minutes + r.cook_minutes) ASC, r.id ASC
                """
            )
            recipe_rows = cur.fetchall()
            if not recipe_rows:
                return []

            recipe_ids = [r["id"] for r in recipe_rows]

            cur.execute(
                """
                SELECT
                    ri.recipe_id::text AS recipe_id,
                    ri.ingredient_id::text AS ingredient_id,
                    i.name_vi,
                    i.category,
                    ri.is_required,
                    ri.role,
                    ri.dish_role,
                    ri.weight::float AS weight,
                    ri.grams::float AS grams,
                    ri.display_quantity,
                    ri.sort_order
                FROM public.recipe_ingredients ri
                JOIN public.ingredients i ON i.id = ri.ingredient_id
                WHERE ri.recipe_id::text = ANY(%s)
                ORDER BY ri.recipe_id, ri.sort_order ASC, i.name_vi ASC
                """,
                (recipe_ids,),
            )
            all_ing_rows = cur.fetchall()

            cur.execute(
                """
                SELECT recipe_id::text AS recipe_id, allergen_code
                FROM public.recipe_allergens
                WHERE recipe_id::text = ANY(%s)
                ORDER BY recipe_id, allergen_code ASC
                """,
                (recipe_ids,),
            )
            all_allergen_rows = cur.fetchall()

            cur.execute(
                """
                SELECT
                    recipe_id::text AS recipe_id,
                    step_no,
                    instruction,
                    estimated_minutes
                FROM public.recipe_steps
                WHERE recipe_id::text = ANY(%s)
                ORDER BY recipe_id, step_no ASC
                """,
                (recipe_ids,),
            )
            all_step_rows = cur.fetchall()

        ings_by_recipe: dict[str, list[RecipeIngredientRecord]] = {rid: [] for rid in recipe_ids}
        for ir in all_ing_rows:
            ings_by_recipe[ir["recipe_id"]].append(
                RecipeIngredientRecord(
                    ingredient_id=ir["ingredient_id"],
                    name_vi=ir["name_vi"],
                    category=ir["category"],
                    is_required=bool(ir["is_required"]),
                    role=ir["role"],
                    dish_role=ir.get("dish_role")
                    or ("main" if ir["role"] in ("core", "primary") else "sub"),
                    weight=float(ir["weight"]),
                    grams=float(ir["grams"]) if ir.get("grams") is not None else None,
                    display_quantity=ir.get("display_quantity"),
                    sort_order=int(ir["sort_order"]),
                )
            )

        allergens_by_recipe: dict[str, list[str]] = {rid: [] for rid in recipe_ids}
        for ar in all_allergen_rows:
            allergens_by_recipe[ar["recipe_id"]].append(ar["allergen_code"])

        steps_by_recipe: dict[str, list[RecipeStepRecord]] = {rid: [] for rid in recipe_ids}
        for sr in all_step_rows:
            steps_by_recipe[sr["recipe_id"]].append(
                RecipeStepRecord(
                    step_no=int(sr["step_no"]),
                    instruction=sr["instruction"],
                    estimated_minutes=(
                        int(sr["estimated_minutes"])
                        if sr.get("estimated_minutes") is not None
                        else None
                    ),
                )
            )

        return [
            RecipeRecord(
                id=r["id"],
                slug=r["slug"],
                name_vi=r["name_vi"],
                description=r.get("description"),
                cuisine_code=r["cuisine_code"],
                country_code=r.get("country_code"),
                cooking_method=r.get("cooking_method"),
                required_equipment=list(r.get("required_equipment") or []),
                base_servings=int(r.get("base_servings") or 2),
                prep_minutes=int(r["prep_minutes"]),
                cook_minutes=int(r["cook_minutes"]),
                quality_score=float(r.get("quality_score") or 1.0),
                cover_image_url=resolve_cover_image_url(r.get("cover_image_path")),
                source_name=r.get("source_name"),
                source_url=r.get("source_url"),
                content_license=r.get("content_license"),
                status=r["status"],
                ingredients=ings_by_recipe.get(r["id"], []),
                steps=steps_by_recipe.get(r["id"], []),
                allergen_ids=allergens_by_recipe.get(r["id"], []),
            )
            for r in recipe_rows
        ]

    def get_user_preferences(self, user_id: str) -> UserPreferencesRecord | None:
        if not user_id:
            return None
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    user_id::text AS user_id,
                    allergic_ingredient_ids,
                    kitchen_spice_ids,
                    favorite_ingredient_ids,
                    excluded_allergen_ids,
                    available_equipment,
                    updated_at
                FROM public.user_preferences
                WHERE user_id::text = %s
                """,
                (user_id,),
            )
            row = cur.fetchone()
        if not row:
            return None
        return UserPreferencesRecord(
            user_id=row["user_id"],
            allergic_ingredient_ids=list(row.get("allergic_ingredient_ids") or []),
            kitchen_spice_ids=list(row.get("kitchen_spice_ids") or []),
            favorite_ingredient_ids=list(row.get("favorite_ingredient_ids") or []),
            excluded_allergen_ids=list(row.get("excluded_allergen_ids") or []),
            available_equipment=(
                list(row["available_equipment"])
                if row.get("available_equipment") is not None
                else None
            ),
            updated_at=row.get("updated_at"),
        )

    def upsert_user_preferences(self, prefs: UserPreferencesRecord) -> UserPreferencesRecord:
        from psycopg.types.json import Jsonb

        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.user_preferences (
                    user_id,
                    allergic_ingredient_ids,
                    kitchen_spice_ids,
                    favorite_ingredient_ids,
                    excluded_allergen_ids,
                    available_equipment
                )
                VALUES (%s::uuid, %s, %s, %s, %s, %s)
                ON CONFLICT (user_id) DO UPDATE
                SET allergic_ingredient_ids = EXCLUDED.allergic_ingredient_ids,
                    kitchen_spice_ids = EXCLUDED.kitchen_spice_ids,
                    favorite_ingredient_ids = EXCLUDED.favorite_ingredient_ids,
                    excluded_allergen_ids = EXCLUDED.excluded_allergen_ids,
                    available_equipment = EXCLUDED.available_equipment,
                    updated_at = now()
                RETURNING updated_at
                """,
                (
                    prefs.user_id,
                    Jsonb(list(prefs.allergic_ingredient_ids)),
                    Jsonb(list(prefs.kitchen_spice_ids)),
                    Jsonb(list(prefs.favorite_ingredient_ids)),
                    Jsonb(list(prefs.excluded_allergen_ids)),
                    Jsonb(list(prefs.available_equipment))
                    if prefs.available_equipment is not None
                    else None,
                ),
            )
            ret = cur.fetchone()
            conn.commit()
        prefs.updated_at = ret["updated_at"] if ret else datetime.now(timezone.utc)
        return prefs

    def get_active_ai_model(self) -> AIModelRecord | None:
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    id::text AS id,
                    version,
                    family,
                    dataset_version,
                    artifact_ref,
                    class_count,
                    confidence_threshold::float AS confidence_threshold,
                    review_threshold::float AS review_threshold,
                    status
                FROM public.ai_models
                WHERE status = 'active'
                LIMIT 1
                """
            )
            m = cur.fetchone()
            if not m:
                return None

            cur.execute(
                """
                SELECT
                    l.id::text AS id,
                    l.model_id::text AS model_id,
                    l.class_index,
                    l.class_name,
                    l.ingredient_id::text AS ingredient_id,
                    i.name_vi AS ingredient_name_vi,
                    i.category,
                    i.is_active
                FROM public.ai_labels l
                JOIN public.ingredients i ON i.id = l.ingredient_id
                WHERE l.model_id::text = %s
                ORDER BY l.class_index ASC
                """,
                (m["id"],),
            )
            lbl_rows = cur.fetchall()

        labels_by_idx = {
            int(r["class_index"]): AILabelRecord(
                id=r["id"],
                model_id=r["model_id"],
                class_index=int(r["class_index"]),
                class_name=r["class_name"],
                ingredient_id=r["ingredient_id"],
                ingredient_name_vi=r["ingredient_name_vi"],
                category=r["category"],
                is_active=bool(r["is_active"]),
            )
            for r in lbl_rows
        }
        return _overlay_expanded_artifact_labels(
            AIModelRecord(
                id=m["id"],
                version=m["version"],
                family=m["family"],
                dataset_version=m["dataset_version"],
                artifact_ref=m["artifact_ref"],
                class_count=int(m["class_count"]),
                confidence_threshold=float(m["confidence_threshold"]),
                review_threshold=float(m["review_threshold"]),
                status=m["status"],
                labels_by_index=labels_by_idx,
            )
        )

    def create_scan_session(
        self,
        user_id: str,
        model_id: str,
        detections: list[dict[str, Any]] | None = None,
        ingredient_ids: list[str] | None = None,
        provenance: str = "ai",
    ) -> ScanSessionRecord:
        safe_provenance = provenance if provenance in _VALID_SCAN_PROVENANCES else "ai"
        scan_id = str(uuid4())
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.scan_sessions (id, user_id, model_id)
                VALUES (%s::uuid, %s::uuid, %s::uuid)
                """,
                (scan_id, user_id, model_id),
            )
            if detections:
                cur.executemany(
                    """
                    INSERT INTO public.scan_detections (
                        scan_session_id, ai_label_id, confidence,
                        x1, y1, x2, y2, needs_confirmation
                    )
                    VALUES (%s::uuid, %s::uuid, %s, %s, %s, %s, %s, %s)
                    """,
                    [
                        (
                            scan_id,
                            det["ai_label_id"],
                            det["confidence"],
                            det["x1"],
                            det["y1"],
                            det["x2"],
                            det["y2"],
                            det.get("needs_confirmation", False),
                        )
                        for det in detections
                    ],
                )
            if ingredient_ids:
                cur.executemany(
                    """
                    INSERT INTO public.scan_ingredients (scan_session_id, ingredient_id, provenance)
                    VALUES (%s::uuid, %s::uuid, %s)
                    ON CONFLICT (scan_session_id, ingredient_id) DO NOTHING
                    """,
                    [(scan_id, iid, safe_provenance) for iid in ingredient_ids],
                )
            conn.commit()
        return ScanSessionRecord(
            id=scan_id,
            user_id=user_id,
            model_id=model_id,
            ingredient_ids=list(ingredient_ids or []),
            detections=list(detections or []),
        )

    def verify_and_sync_scan_ingredients(
        self,
        scan_id: str,
        user_id: str | None,
        ingredient_ids: list[str],
    ) -> bool:
        if not user_id:
            return False
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id::text AS user_id
                FROM public.scan_sessions
                WHERE id::text = %s
                """,
                (scan_id,),
            )
            row = cur.fetchone()
            if not row or row["user_id"] != user_id:
                return False

            cur.execute(
                "DELETE FROM public.scan_ingredients WHERE scan_session_id::text = %s",
                (scan_id,),
            )
            if ingredient_ids:
                cur.executemany(
                    """
                    INSERT INTO public.scan_ingredients (scan_session_id, ingredient_id, provenance)
                    VALUES (%s::uuid, %s::uuid, 'corrected')
                    ON CONFLICT (scan_session_id, ingredient_id) DO NOTHING
                    """,
                    [(scan_id, iid) for iid in ingredient_ids],
                )
            conn.commit()
        return True


_default_repo: CatalogRepository | None = None

# Backward-compatible aliases for seed fixture builders
_default_seed_ingredients = build_default_seed_ingredients
_default_seed_recipes = build_default_seed_recipes


def get_catalog_repo() -> CatalogRepository:
    global _default_repo
    if _default_repo is not None:
        return _default_repo
    if is_db_configured():
        _default_repo = PostgresCatalogRepository(settings.database_url or settings.direct_url)
    else:
        _default_repo = InMemoryCatalogRepository()
    return _default_repo


def set_catalog_repo(repo: CatalogRepository | None) -> None:
    global _default_repo
    if _default_repo is not None and _default_repo is not repo:
        close_fn = getattr(_default_repo, "close", None)
        if callable(close_fn):
            close_fn()
    _default_repo = repo


def close_catalog_repo() -> None:
    """Release any active singleton catalog repository connection pool during app shutdown."""
    set_catalog_repo(None)
