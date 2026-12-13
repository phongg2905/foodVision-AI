/**
 * Định nghĩa kiểu dữ liệu (DTOs) khớp 100% với docs/03-api/openapi.yaml (v1.1.0)
 * và backend/app/schemas/{catalog,recipes,recommendations}.py (ConfigDict extra="forbid").
 */

export type IngredientCategory =
  | 'vegetable'
  | 'protein'
  | 'seafood'
  | 'spice'
  | 'pantry'
  | 'other';

export interface Ingredient {
  id: string;
  slug: string;
  name_vi: string;
  category: IngredientCategory;
  is_active: boolean;
}

export interface PagedIngredients {
  items: Ingredient[];
  total: number;
  limit: number;
  offset: number;
}

export type CuisineCode = 'VN' | 'EU' | 'US';

export interface RecipeSummary {
  id: string;
  slug: string;
  name_vi: string;
  cuisine_code: CuisineCode;
  prep_minutes: number;
  cook_minutes: number;
  total_minutes: number;
  cover_image_url: string | null;
}

export interface PagedRecipes {
  items: RecipeSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface RecipeIngredientView {
  ingredient_id: string;
  name_vi: string;
  category: IngredientCategory;
  is_required: boolean;
  grams?: number | null;
  display_quantity: string | null;
  scaled_display_quantity?: string | null;
  scaling_hint_vi?: string | null;
  sort_order: number;
}

export interface RecipeStepView {
  step_no: number;
  instruction: string;
  estimated_minutes: number | null;
}

export interface NutritionTag {
  id: string;
  code: string;
  name_vi: string;
  description: string | null;
  is_active?: boolean;
}

export interface NutritionEvidence {
  tag: NutritionTag;
  source_urls: string[];
  note: string | null;
}

export interface USDANutritionEstimate {
  kcal: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
  source_urls: string[];
  scaling_factor: number;
  scaling_warning_vi?: string | null;
  usda_coverage_ratio?: number;
  excluded_optional_notes_vi?: string[];
  raw_portion_note_vi?: string;
}

export interface RecipeDetail extends RecipeSummary {
  description: string | null;
  country_code: string | null;
  base_servings?: number;
  servings?: number;
  ingredients: RecipeIngredientView[];
  steps: RecipeStepView[];
  nutrition_evidence: NutritionEvidence[];
  usda_nutrition?: USDANutritionEstimate | null;
  nutrition_disclaimer_vi?: string;
  source_name: string | null;
  source_url: string | null;
  content_license: string | null;
}

export interface ErrorDetail {
  field?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface ErrorResponse {
  error?: {
    code: string;
    message: string;
    details?: ErrorDetail[] | Record<string, unknown>;
    trace_id: string;
  };
  code?: string;
  message?: string;
  details?: ErrorDetail[] | Record<string, unknown>;
  request_id?: string;
}

export type MaxDurationFilter = 15 | 30 | 60 | null;

export interface RecipeListParams {
  q?: string;
  cuisine_code?: CuisineCode | null;
  max_total_minutes?: MaxDurationFilter;
  limit?: number;
  offset?: number;
}

export interface IngredientListParams {
  q?: string;
  category?: IngredientCategory;
  exclude_pantry?: boolean;
  limit?: number;
  offset?: number;
}

export interface RecommendDraftPayload {
  ingredient_ids: string[];
  excluded_pantry_ids: string[];
  main_ingredient_ids?: string[];
  desired_hours?: number;
  cuisine_codes?: CuisineCode[];
  max_total_minutes?: MaxDurationFilter;
  scan_id?: string | null;
}

export type AvailabilityStatus = 'ready' | 'missing';

export type ReasoningStatus = 'READY' | 'UNKNOWN' | 'MISSING_CONFIRMED';

export interface ScoreBreakdown {
  C: number;
  G: number;
  T: number;
  P: number;
}

export interface ScoreContributions {
  C: number;
  G: number;
  T: number;
  P: number;
}

export type AllergenCode =
  | 'egg'
  | 'soy'
  | 'fish'
  | 'shellfish'
  | 'milk'
  | 'gluten'
  | 'peanut';

export interface PersonalizationBreakdown {
  lambda_pers: number;
  lr_probability: number;
  lr_delta: number;
}

export interface BlockedSummary {
  total_blocked: number;
  allergen: number;
  equipment: number;
  time: number;
  cuisine: number;
}

export interface RecommendRequest {
  missing_ingredient_ids?: string[];
  excluded_allergen_ids?: AllergenCode[];
  available_equipment?: string[] | null;
  allow_substitutions?: boolean;
  ingredient_ids: string[];
  main_ingredient_ids?: string[];
  desired_hours?: number;
  allergic_ingredient_ids?: string[];
  kitchen_spice_ids?: string[] | null;
  excluded_pantry_ids?: string[];
  favorite_ingredient_ids?: string[];
  max_total_minutes?: number | null;
  cuisine_codes?: CuisineCode[];
  include_missing?: boolean;
  diversify?: boolean;
  limit?: number;
  scan_id?: string | null;
}

export interface RecommendationItem {
  base_score?: number | null;
  personalization_breakdown?: PersonalizationBreakdown | null;
  substitution_notes?: string[];
  recipe: RecipeSummary;
  availability: AvailabilityStatus;
  reasoning_status: ReasoningStatus;
  score: number;
  matched_ingredient_ids: string[];
  missing_required_ingredient_ids: string[];
  missing_optional_ingredient_ids: string[];
  score_breakdown: ScoreBreakdown;
  score_contributions: ScoreContributions;
  explanation_vi: string;
}

export interface RecommendResponse {
  blocked_summary?: BlockedSummary | null;
  items: RecommendationItem[];
  total: number;
  limit: number;
}

/* ============================================================================
   GĐ3 - TP01, TP02, TP14: Vision AI Detection & HITL Schemas (ADR-010, ADR-013)
   Khớp 100% với backend/app/schemas/ai.py & docs/03-api/openapi.yaml (v1.1.0)
   ============================================================================ */

export const REVIEW_CONFIDENCE_THRESHOLD = 0.8;
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB (FR-03)

export interface BBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Detection {
  class_index: number;
  class_name: string;
  ingredient_id: string | null;
  ingredient_name: string | null;
  confidence: number;
  needs_confirmation: boolean;
  bbox: BBox;
}

export interface SuggestedIngredient {
  ingredient_id: string;
  name_vi: string;
  max_confidence: number;
}

export interface DetectResponse {
  scan_id: string | null;
  model_version: string;
  detections: Detection[];
  suggested_ingredients: SuggestedIngredient[];
  clear_ingredients: SuggestedIngredient[];
  uncertain_ingredients: SuggestedIngredient[];
}

/* ============================================================================
   GĐ4 - Hồ sơ Cá nhân hóa 3 Danh sách Nguyên liệu (/preferences — ADR-013)
   Khớp 100% với backend/app/schemas/preferences.py
   ============================================================================ */

export interface UserPreferencesView {
  excluded_allergen_ids?: AllergenCode[];
  available_equipment?: string[] | null;
  user_id: string;
  allergic_ingredient_ids: string[];
  kitchen_spice_ids: string[];
  favorite_ingredient_ids: string[];
  updated_at: string | null;
}

export interface UserPreferencesUpdate {
  excluded_allergen_ids?: AllergenCode[];
  available_equipment?: string[] | null;
  allergic_ingredient_ids?: string[];
  kitchen_spice_ids?: string[];
  favorite_ingredient_ids?: string[];
}

/* ============================================================================
   GĐ4 - Yêu thích (/favorites), Đánh giá (/feedback) & Lịch sử quét (/scan-sessions)
   Khớp 100% với backend/app/schemas/user_features.py
   ============================================================================ */

export interface PersonalizationStateView {
  user_id: string;
  personalization_enabled?: boolean;
  feedback_count: number;
  is_cold_start: boolean;
  effective_lambda: number;
  model_version?: string | null;
  schema_version?: string | null;
  theta_by_feature?: Record<string, number>;
  updated_at?: string | null;
  min_feedback_for_blend?: number;
}

export interface FavoriteCreate {
  recipe_id: string;
}

export interface FavoriteView {
  recipe_id: string;
  created_at: string;
  recipe: RecipeSummary;
}

export interface PagedFavorites {
  items: FavoriteView[];
  total: number;
  limit: number;
  offset: number;
}

export interface FeedbackCreate {
  recipe_id: string;
  scan_id?: string | null;
  rating: number;
  note?: string | null;
}

export interface FeedbackView {
  id: string;
  recipe_id: string;
  rating: number;
  created_at: string;
}

export interface ScanSessionSummary {
  id: string;
  model_version: string;
  created_at: string;
  ingredients_count: number;
}

export interface PagedScanSessions {
  items: ScanSessionSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface ScanSessionDetail {
  id: string;
  model_version: string;
  created_at: string;
  detections: Detection[];
  confirmed_ingredient_ids: string[];
}

/* ============================================================================
   GĐ4 - Quản trị Hệ thống Admin CMS (/api/v1/admin/* — FR-13..FR-17)
   Khớp 100% với backend/app/schemas/admin.py (extra="forbid")
   ============================================================================ */

export type RecipeStatus = 'draft' | 'published' | 'archived';
export type IngredientRole = 'core' | 'secondary' | 'spice' | 'optional';
export type DishRole = 'main' | 'sub';
export type AIModelStatus = 'draft' | 'active' | 'archived';
export type AuditEntityType =
  | 'recipes'
  | 'ingredients'
  | 'ai_models'
  | 'ai_labels'
  | 'nutrition_tags';

export interface RecipeIngredientInput {
  ingredient_id: string;
  is_required: boolean;
  role?: IngredientRole | null;
  dish_role?: DishRole | null;
  weight?: number | null;
  grams?: number | null;
  display_quantity?: string | null;
  sort_order?: number;
}

export interface RecipeStepInput {
  step_no: number;
  instruction: string;
  estimated_minutes?: number | null;
}

export interface RecipeCreate {
  slug: string;
  name_vi: string;
  description?: string | null;
  cuisine_code: CuisineCode;
  country_code?: string | null;
  prep_minutes: number;
  cook_minutes: number;
  cover_image_path?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  content_license?: string | null;
  ingredients: RecipeIngredientInput[];
  steps: RecipeStepInput[];
}

export interface RecipePatch {
  slug?: string | null;
  name_vi?: string | null;
  description?: string | null;
  cuisine_code?: CuisineCode | null;
  country_code?: string | null;
  prep_minutes?: number | null;
  cook_minutes?: number | null;
  cover_image_path?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  content_license?: string | null;
  ingredients?: RecipeIngredientInput[] | null;
  steps?: RecipeStepInput[] | null;
}

export interface RecipeStatusPatch {
  status: RecipeStatus;
}

export interface AdminRecipeView {
  id: string;
  slug: string;
  name_vi: string;
  status: RecipeStatus;
  updated_at: string;
}

export interface PagedAdminRecipes {
  items: AdminRecipeView[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminRecipeDetail extends RecipeDetail {
  status: RecipeStatus;
  author_id: string;
  updated_at: string;
}

export interface IngredientCreate {
  slug: string;
  name_vi: string;
  category: IngredientCategory;
  is_active?: boolean;
  aliases?: string[];
}

export interface IngredientPatch {
  slug?: string | null;
  name_vi?: string | null;
  category?: IngredientCategory | null;
  is_active?: boolean | null;
  aliases?: string[] | null;
}

export interface NutritionTagCreate {
  code: string;
  name_vi: string;
  description: string;
  is_active?: boolean;
}

export interface NutritionTagPatch {
  name_vi?: string | null;
  description?: string | null;
  is_active?: boolean | null;
}

export interface IngredientTagMapping {
  nutrition_tag_id: string;
  source_url: string;
  note?: string | null;
}

export interface IngredientTagMapRequest {
  tags: IngredientTagMapping[];
}

export interface AIModel {
  id: string;
  version: string;
  family: string;
  dataset_version: string;
  status: AIModelStatus;
  confidence_threshold: number;
}

export interface AIModelCreate {
  version: string;
  family: string;
  dataset_version: string;
  artifact_ref: string;
  confidence_threshold?: number;
  class_count?: number;
}

export interface AIModelStatusPatch {
  status: AIModelStatus;
}

export interface PagedAIModels {
  items: AIModel[];
  total: number;
  limit: number;
  offset: number;
}

export interface AILabel {
  id: string;
  model_id: string;
  class_index: number;
  class_name: string;
  ingredient_id: string;
}

export interface AILabelCreate {
  model_id: string;
  class_index: number;
  class_name: string;
  ingredient_id: string;
}

export interface AILabelPatch {
  ingredient_id: string;
}

export interface PagedAILabels {
  items: AILabel[];
  total: number;
  limit: number;
  offset: number;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
}

export interface PagedAuditLogs {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
}
