import {
  ApiClientError,
  apiGetWithFallback,
  apiPatchWithFallback,
  apiPostWithFallback,
  apiPutWithFallback,
  getRegisteredAccessToken,
} from './client';
import {
  MOCK_MAIN_INGREDIENTS,
  MOCK_PANTRY_INGREDIENTS,
  MOCK_RECIPES,
} from './mockData';
import {
  AILabel,
  AILabelCreate,
  AILabelPatch,
  AIModel,
  AIModelCreate,
  AIModelStatus,
  AIModelStatusPatch,
  AdminRecipeDetail,
  AdminRecipeView,
  AuditLog,
  Ingredient,
  IngredientCategory,
  IngredientCreate,
  IngredientPatch,
  IngredientTagMapRequest,
  NutritionEvidence,
  NutritionTag,
  NutritionTagCreate,
  NutritionTagPatch,
  PagedAILabels,
  PagedAIModels,
  PagedAdminRecipes,
  PagedAuditLogs,
  PagedIngredients,
  RecipeCreate,
  RecipePatch,
  RecipeStatus,
  RecipeStatusPatch,
} from './types';

const ADMIN_SEED_UUID = '00000000-0000-4000-8000-000000000001';
const HTTP_URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

interface MockAdminState {
  recipes: AdminRecipeDetail[];
  ingredients: Array<Ingredient & { aliases: string[] }>;
  nutritionTags: NutritionTag[];
  ingredientTagMap: Map<string, NutritionEvidence[]>;
  aiModels: AIModel[];
  aiLabels: AILabel[];
  auditLogs: AuditLog[];
}

let mockAdminState: MockAdminState | null = null;

function buildInitialMockAdminState(): MockAdminState {
  const nowIso = new Date().toISOString();
  const baseIngredients = [
    ...MOCK_MAIN_INGREDIENTS,
    ...MOCK_PANTRY_INGREDIENTS,
  ].map((ing) => ({
    ...ing,
    aliases: [ing.name_vi.toLowerCase()],
  }));

  const baseRecipes: AdminRecipeDetail[] = MOCK_RECIPES.slice(0, 8).map(
    (rec) => ({
      ...rec,
      description: `Công thức ${rec.name_vi} chuẩn định lượng gia đình Việt.`,
      country_code: rec.cuisine_code === 'VN' ? 'VN' : null,
      ingredients: [
        {
          ingredient_id: MOCK_MAIN_INGREDIENTS[0]?.id ?? '11111111-1111-4111-8111-111111111101',
          name_vi: MOCK_MAIN_INGREDIENTS[0]?.name_vi ?? 'Cà chua',
          category: MOCK_MAIN_INGREDIENTS[0]?.category ?? 'vegetable',
          is_required: true,
          grams: 150,
          display_quantity: '150g',
          sort_order: 0,
        },
      ],
      steps: [
        {
          step_no: 1,
          instruction: 'Sơ chế nguyên liệu và chế biến theo định lượng chuẩn.',
          estimated_minutes: rec.cook_minutes,
        },
      ],
      nutrition_evidence: [],
      usda_nutrition: null,
      source_name: 'FoodVision Editorial',
      source_url: null,
      content_license: 'CC-BY-4.0',
      status: 'published' as RecipeStatus,
      author_id: ADMIN_SEED_UUID,
      updated_at: nowIso,
    })
  );

  const defaultModelId = '33333333-3333-4333-8333-333333333301';
  const defaultModels: AIModel[] = [
    {
      id: defaultModelId,
      version: 'yolo11n-foodvision-v1',
      family: 'yolo11n',
      dataset_version: 'vn-kitchen-20c-v1',
      status: 'active',
      confidence_threshold: 0.25,
    },
  ];

  const defaultLabels: AILabel[] = MOCK_MAIN_INGREDIENTS.slice(0, 20).map(
    (ing, idx) => ({
      id: `55555555-5555-4555-8555-${String(idx + 1).padStart(12, '0')}`,
      model_id: defaultModelId,
      class_index: idx,
      class_name: ing.slug,
      ingredient_id: ing.id,
    })
  );

  const defaultTags: NutritionTag[] = [
    {
      id: '77777777-7777-4777-8777-777777777701',
      code: 'HIGH_PROTEIN',
      name_vi: 'Giàu đạm',
      description: 'Cung cấp nguồn protein thiết yếu cho bữa ăn gia đình.',
      is_active: true,
    },
    {
      id: '77777777-7777-4777-8777-777777777702',
      code: 'RICH_FIBER',
      name_vi: 'Giàu chất xơ',
      description: 'Hỗ trợ tiêu hóa lành mạnh từ nhóm rau củ tươi.',
      is_active: true,
    },
  ];

  return {
    recipes: baseRecipes,
    ingredients: baseIngredients,
    nutritionTags: defaultTags,
    ingredientTagMap: new Map(),
    aiModels: defaultModels,
    aiLabels: defaultLabels,
    auditLogs: [],
  };
}

function getMockAdminState(): MockAdminState {
  if (!mockAdminState) {
    mockAdminState = buildInitialMockAdminState();
  }
  return mockAdminState;
}

export function resetMockAdminStore(): void {
  mockAdminState = null;
}

/**
 * SEC-03: Trong cả chế độ live lẫn mock, tuyệt đối KHÔNG đọc localStorage để xét quyền Admin.
 * Quyền luôn được xác minh từ Authorization token hiện hành.
 */
function requireMockAdminActorId(): string {
  const token = getRegisteredAccessToken();
  if (!token) {
    throw new ApiClientError(
      401,
      'UNAUTHORIZED',
      'Cần xác thực Bearer token hợp lệ để truy cập phân hệ Quản trị.'
    );
  }
  const normalized = token.startsWith('user:')
    ? token.slice('user:'.length).trim()
    : token;
  if (normalized !== ADMIN_SEED_UUID && !token.includes('mock-admin-jwt')) {
    throw new ApiClientError(
      403,
      'FORBIDDEN',
      'Tài khoản hiện tại không có quyền Quản trị viên (Admin).'
    );
  }
  return ADMIN_SEED_UUID;
}

function appendMockAudit(
  state: MockAdminState,
  actorId: string,
  action: string,
  entityType: string,
  entityId: string
): void {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `aaaaaaaa-aaaa-4aaa-8aaa-${String(Date.now()).slice(-12).padStart(12, '0')}`;
  state.auditLogs.unshift({
    id,
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    created_at: new Date().toISOString(),
  });
}

function validateMockPublishable(
  state: MockAdminState,
  recipe: AdminRecipeDetail
): void {
  if (!recipe.name_vi.trim() || recipe.total_minutes <= 0) {
    throw new ApiClientError(
      400,
      'RECIPE_NOT_PUBLISHABLE',
      'Công thức chưa đủ điều kiện xuất bản: tổng thời gian nấu phải lớn hơn 0 phút.'
    );
  }
  const hasRequiredIng = recipe.ingredients.some((it) => {
    const catIng = state.ingredients.find((i) => i.id === it.ingredient_id);
    return it.is_required && Boolean(catIng?.is_active);
  });
  if (!hasRequiredIng) {
    throw new ApiClientError(
      400,
      'RECIPE_NOT_PUBLISHABLE',
      'Công thức phải có ít nhất 1 nguyên liệu bắt buộc đang hoạt động (BR-01).'
    );
  }
  if (
    recipe.steps.length === 0 ||
    recipe.steps.some((st) => !st.instruction.trim())
  ) {
    throw new ApiClientError(
      400,
      'RECIPE_NOT_PUBLISHABLE',
      'Công thức phải có ít nhất 1 bước chế biến hợp lệ trước khi xuất bản (BR-01).'
    );
  }
}

/* ============================================================================
   1. Admin Recipes
   ============================================================================ */

export async function listAdminRecipes(
  status?: RecipeStatus | null,
  limit = 20,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAdminRecipes> {
  return apiGetWithFallback<PagedAdminRecipes>(
    '/admin/recipes',
    { status: status ?? undefined, limit, offset },
    () => {
      requireMockAdminActorId();
      const state = getMockAdminState();
      const filtered = status
        ? state.recipes.filter((r) => r.status === status)
        : state.recipes;
      const items: AdminRecipeView[] = filtered
        .slice(offset, offset + limit)
        .map((r) => ({
          id: r.id,
          slug: r.slug,
          name_vi: r.name_vi,
          status: r.status,
          updated_at: r.updated_at,
        }));
      return {
        items,
        total: filtered.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function getAdminRecipe(
  recipeId: string,
  signal?: AbortSignal
): Promise<AdminRecipeDetail> {
  return apiGetWithFallback<AdminRecipeDetail>(
    `/admin/recipes/${encodeURIComponent(recipeId)}`,
    {},
    () => {
      requireMockAdminActorId();
      const state = getMockAdminState();
      const found = state.recipes.find((r) => r.id === recipeId);
      if (!found) {
        throw new ApiClientError(
          404,
          'RECIPE_NOT_FOUND',
          'Không tìm thấy công thức trong phân hệ quản trị.'
        );
      }
      return { ...found };
    },
    signal
  );
}

export async function createAdminRecipe(
  payload: RecipeCreate,
  signal?: AbortSignal
): Promise<AdminRecipeView> {
  return apiPostWithFallback<RecipeCreate, AdminRecipeView>(
    '/admin/recipes',
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      if (state.recipes.some((r) => r.slug === payload.slug.trim())) {
        throw new ApiClientError(
          409,
          'DUPLICATE_SLUG',
          `Slug công thức "${payload.slug}" đã tồn tại.`
        );
      }
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `22222222-2222-4222-8222-${String(Date.now()).slice(-12).padStart(12, '0')}`;
      const nowIso = new Date().toISOString();
      const detail: AdminRecipeDetail = {
        id,
        slug: payload.slug.trim(),
        name_vi: payload.name_vi.trim(),
        description: payload.description ?? null,
        cuisine_code: payload.cuisine_code,
        country_code: payload.country_code ?? null,
        prep_minutes: payload.prep_minutes,
        cook_minutes: payload.cook_minutes,
        total_minutes: payload.prep_minutes + payload.cook_minutes,
        cover_image_url: payload.cover_image_path ?? null,
        ingredients: payload.ingredients.map((ing, idx) => {
          const foundIng = state.ingredients.find(
            (i) => i.id === ing.ingredient_id
          );
          return {
            ingredient_id: ing.ingredient_id,
            name_vi: foundIng?.name_vi ?? ing.ingredient_id,
            category: foundIng?.category ?? 'other',
            is_required: ing.is_required,
            grams: ing.grams ?? null,
            display_quantity: ing.display_quantity ?? null,
            sort_order: ing.sort_order ?? idx,
          };
        }),
        steps: payload.steps.map((st) => ({
          step_no: st.step_no,
          instruction: st.instruction,
          estimated_minutes: st.estimated_minutes ?? null,
        })),
        nutrition_evidence: [],
        usda_nutrition: null,
        source_name: payload.source_name ?? null,
        source_url: payload.source_url ?? null,
        content_license: payload.content_license ?? null,
        status: 'draft',
        author_id: actorId,
        updated_at: nowIso,
      };
      state.recipes.unshift(detail);
      appendMockAudit(state, actorId, 'CREATE_RECIPE', 'recipes', id);
      return {
        id: detail.id,
        slug: detail.slug,
        name_vi: detail.name_vi,
        status: detail.status,
        updated_at: detail.updated_at,
      };
    },
    signal
  );
}

export async function patchAdminRecipe(
  recipeId: string,
  payload: RecipePatch,
  signal?: AbortSignal
): Promise<AdminRecipeView> {
  return apiPatchWithFallback<RecipePatch, AdminRecipeView>(
    `/admin/recipes/${encodeURIComponent(recipeId)}`,
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const idx = state.recipes.findIndex((r) => r.id === recipeId);
      if (idx === -1) {
        throw new ApiClientError(
          404,
          'RECIPE_NOT_FOUND',
          'Không tìm thấy công thức cần cập nhật.'
        );
      }
      const current = state.recipes[idx];
      const nextPrep = payload.prep_minutes ?? current.prep_minutes;
      const nextCook = payload.cook_minutes ?? current.cook_minutes;

      const candidate: AdminRecipeDetail = {
        ...current,
        slug: payload.slug ? payload.slug.trim() : current.slug,
        name_vi: payload.name_vi ? payload.name_vi.trim() : current.name_vi,
        description:
          payload.description !== undefined
            ? payload.description
            : current.description,
        cuisine_code: payload.cuisine_code ?? current.cuisine_code,
        prep_minutes: nextPrep,
        cook_minutes: nextCook,
        total_minutes: nextPrep + nextCook,
        ingredients: payload.ingredients
          ? payload.ingredients.map((ing, iIdx) => {
              const foundIng = state.ingredients.find(
                (i) => i.id === ing.ingredient_id
              );
              return {
                ingredient_id: ing.ingredient_id,
                name_vi: foundIng?.name_vi ?? ing.ingredient_id,
                category: foundIng?.category ?? 'other',
                is_required: ing.is_required,
                grams: ing.grams ?? null,
                display_quantity: ing.display_quantity ?? null,
                sort_order: ing.sort_order ?? iIdx,
              };
            })
          : current.ingredients,
        steps: payload.steps
          ? payload.steps.map((st) => ({
              step_no: st.step_no,
              instruction: st.instruction,
              estimated_minutes: st.estimated_minutes ?? null,
            }))
          : current.steps,
        updated_at: new Date().toISOString(),
      };

      if (candidate.status === 'published') {
        validateMockPublishable(state, candidate);
      }

      state.recipes[idx] = candidate;
      appendMockAudit(state, actorId, 'UPDATE_RECIPE', 'recipes', recipeId);
      return {
        id: candidate.id,
        slug: candidate.slug,
        name_vi: candidate.name_vi,
        status: candidate.status,
        updated_at: candidate.updated_at,
      };
    },
    signal
  );
}

export async function setAdminRecipeStatus(
  recipeId: string,
  targetStatus: RecipeStatus,
  signal?: AbortSignal
): Promise<AdminRecipeView> {
  const body: RecipeStatusPatch = { status: targetStatus };
  return apiPatchWithFallback<RecipeStatusPatch, AdminRecipeView>(
    `/admin/recipes/${encodeURIComponent(recipeId)}/status`,
    body,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const found = state.recipes.find((r) => r.id === recipeId);
      if (!found) {
        throw new ApiClientError(
          404,
          'RECIPE_NOT_FOUND',
          'Không tìm thấy công thức.'
        );
      }
      if (targetStatus === 'published') {
        validateMockPublishable(state, found);
      }
      found.status = targetStatus;
      found.updated_at = new Date().toISOString();
      appendMockAudit(
        state,
        actorId,
        `SET_RECIPE_STATUS_${targetStatus.toUpperCase()}`,
        'recipes',
        recipeId
      );
      return {
        id: found.id,
        slug: found.slug,
        name_vi: found.name_vi,
        status: found.status,
        updated_at: found.updated_at,
      };
    },
    signal
  );
}

/* ============================================================================
   2. Admin Ingredients & Nutrition Tags
   ============================================================================ */

export async function listAdminIngredients(
  q?: string,
  category?: IngredientCategory | null,
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedIngredients> {
  return apiGetWithFallback<PagedIngredients>(
    '/admin/ingredients',
    { q: q?.trim() || undefined, category: category ?? undefined, limit, offset },
    () => {
      requireMockAdminActorId();
      const state = getMockAdminState();
      const normQ = (q ?? '').trim().toLowerCase();
      const filtered = state.ingredients.filter((ing) => {
        if (category && ing.category !== category) return false;
        if (!normQ) return true;
        return (
          ing.name_vi.toLowerCase().includes(normQ) ||
          ing.slug.toLowerCase().includes(normQ) ||
          ing.aliases.some((a) => a.toLowerCase().includes(normQ))
        );
      });
      return {
        items: filtered.slice(offset, offset + limit).map((ing) => ({
          id: ing.id,
          slug: ing.slug,
          name_vi: ing.name_vi,
          category: ing.category,
          is_active: ing.is_active,
        })),
        total: filtered.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function createAdminIngredient(
  payload: IngredientCreate,
  signal?: AbortSignal
): Promise<Ingredient> {
  return apiPostWithFallback<IngredientCreate, Ingredient>(
    '/admin/ingredients',
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      if (state.ingredients.some((i) => i.slug === payload.slug.trim())) {
        throw new ApiClientError(
          409,
          'DUPLICATE_SLUG',
          `Slug nguyên liệu "${payload.slug}" đã tồn tại trong danh mục.`
        );
      }
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `11111111-1111-4111-8111-${String(Date.now()).slice(-12).padStart(12, '0')}`;
      const created = {
        id,
        slug: payload.slug.trim(),
        name_vi: payload.name_vi.trim(),
        category: payload.category,
        is_active: payload.is_active ?? true,
        aliases: payload.aliases ?? [],
      };
      state.ingredients.unshift(created);
      appendMockAudit(state, actorId, 'CREATE_INGREDIENT', 'ingredients', id);
      return {
        id: created.id,
        slug: created.slug,
        name_vi: created.name_vi,
        category: created.category,
        is_active: created.is_active,
      };
    },
    signal
  );
}

export async function patchAdminIngredient(
  ingredientId: string,
  payload: IngredientPatch,
  signal?: AbortSignal
): Promise<Ingredient> {
  return apiPatchWithFallback<IngredientPatch, Ingredient>(
    `/admin/ingredients/${encodeURIComponent(ingredientId)}`,
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const found = state.ingredients.find((i) => i.id === ingredientId);
      if (!found) {
        throw new ApiClientError(
          404,
          'INGREDIENT_NOT_FOUND',
          'Không tìm thấy nguyên liệu.'
        );
      }
      if (payload.is_active === false && found.is_active) {
        const usedInPublished = state.recipes.some(
          (r) =>
            r.status === 'published' &&
            r.ingredients.some((ri) => ri.ingredient_id === ingredientId)
        );
        const usedInActiveModel = state.aiLabels.some((lbl) => {
          const m = state.aiModels.find((mod) => mod.id === lbl.model_id);
          return m?.status === 'active' && lbl.ingredient_id === ingredientId;
        });
        if (usedInPublished || usedInActiveModel) {
          throw new ApiClientError(
            400,
            'INGREDIENT_IN_USE',
            'Không thể vô hiệu hóa nguyên liệu đang dùng trong công thức đã xuất bản hoặc mô hình AI đang chạy.'
          );
        }
      }
      if (payload.slug) found.slug = payload.slug.trim();
      if (payload.name_vi) found.name_vi = payload.name_vi.trim();
      if (payload.category) found.category = payload.category;
      if (typeof payload.is_active === 'boolean') {
        found.is_active = payload.is_active;
      }
      if (payload.aliases) found.aliases = payload.aliases;
      appendMockAudit(
        state,
        actorId,
        'UPDATE_INGREDIENT',
        'ingredients',
        ingredientId
      );
      return {
        id: found.id,
        slug: found.slug,
        name_vi: found.name_vi,
        category: found.category,
        is_active: found.is_active,
      };
    },
    signal
  );
}

export async function listAdminNutritionTags(
  signal?: AbortSignal
): Promise<NutritionTag[]> {
  return apiGetWithFallback<NutritionTag[]>(
    '/admin/nutrition-tags',
    {},
    () => {
      requireMockAdminActorId();
      return [...getMockAdminState().nutritionTags];
    },
    signal
  );
}

export async function createAdminNutritionTag(
  payload: NutritionTagCreate,
  signal?: AbortSignal
): Promise<NutritionTag> {
  return apiPostWithFallback<NutritionTagCreate, NutritionTag>(
    '/admin/nutrition-tags',
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `77777777-7777-4777-8777-${String(Date.now()).slice(-12).padStart(12, '0')}`;
      const created: NutritionTag = {
        id,
        code: payload.code.trim(),
        name_vi: payload.name_vi.trim(),
        description: payload.description.trim(),
        is_active: payload.is_active ?? true,
      };
      state.nutritionTags.push(created);
      appendMockAudit(
        state,
        actorId,
        'CREATE_NUTRITION_TAG',
        'nutrition_tags',
        id
      );
      return created;
    },
    signal
  );
}

export async function patchAdminNutritionTag(
  tagId: string,
  payload: NutritionTagPatch,
  signal?: AbortSignal
): Promise<NutritionTag> {
  return apiPatchWithFallback<NutritionTagPatch, NutritionTag>(
    `/admin/nutrition-tags/${encodeURIComponent(tagId)}`,
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const found = state.nutritionTags.find((t) => t.id === tagId);
      if (!found) {
        throw new ApiClientError(
          404,
          'TAG_NOT_FOUND',
          'Không tìm thấy nhãn dinh dưỡng.'
        );
      }
      if (payload.name_vi) found.name_vi = payload.name_vi.trim();
      if (payload.description) found.description = payload.description.trim();
      if (typeof payload.is_active === 'boolean') {
        found.is_active = payload.is_active;
      }
      appendMockAudit(
        state,
        actorId,
        'UPDATE_NUTRITION_TAG',
        'nutrition_tags',
        tagId
      );
      return { ...found };
    },
    signal
  );
}

export async function setIngredientNutritionTags(
  ingredientId: string,
  payload: IngredientTagMapRequest,
  signal?: AbortSignal
): Promise<NutritionEvidence[]> {
  return apiPutWithFallback<IngredientTagMapRequest, NutritionEvidence[]>(
    `/admin/ingredients/${encodeURIComponent(ingredientId)}/nutrition-tags`,
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      for (const item of payload.tags) {
        if (!HTTP_URL_RE.test(item.source_url.trim())) {
          throw new ApiClientError(
            422,
            'VALIDATION_ERROR',
            'source_url bắt buộc là đường dẫn HTTP/HTTPS hợp lệ (FR-16, BR-03).'
          );
        }
      }
      const mapped: NutritionEvidence[] = payload.tags.map((item) => {
        const tag = state.nutritionTags.find(
          (t) => t.id === item.nutrition_tag_id
        );
        if (!tag) {
          throw new ApiClientError(
            404,
            'TAG_NOT_FOUND',
            'Không tìm thấy nhãn dinh dưỡng cần gán.'
          );
        }
        return {
          tag,
          source_urls: [item.source_url.trim()],
          note: item.note?.trim() || null,
        };
      });
      state.ingredientTagMap.set(ingredientId, mapped);
      appendMockAudit(
        state,
        actorId,
        'SET_INGREDIENT_NUTRITION_TAGS',
        'ingredients',
        ingredientId
      );
      return mapped;
    },
    signal
  );
}

/* ============================================================================
   3. Admin AI Models & Class Labels
   ============================================================================ */

export async function listAdminAIModels(
  limit = 20,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAIModels> {
  return apiGetWithFallback<PagedAIModels>(
    '/admin/ai-models',
    { limit, offset },
    () => {
      requireMockAdminActorId();
      const state = getMockAdminState();
      return {
        items: state.aiModels.slice(offset, offset + limit),
        total: state.aiModels.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function registerAdminAIModel(
  payload: AIModelCreate,
  signal?: AbortSignal
): Promise<AIModel> {
  return apiPostWithFallback<AIModelCreate, AIModel>(
    '/admin/ai-models',
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `33333333-3333-4333-8333-${String(Date.now()).slice(-12).padStart(12, '0')}`;
      const created: AIModel = {
        id,
        version: payload.version.trim(),
        family: payload.family.trim(),
        dataset_version: payload.dataset_version.trim(),
        status: 'draft',
        confidence_threshold: payload.confidence_threshold ?? 0.25,
      };
      state.aiModels.unshift(created);
      appendMockAudit(state, actorId, 'REGISTER_AI_MODEL', 'ai_models', id);
      return created;
    },
    signal
  );
}

export async function setAdminAIModelStatus(
  modelId: string,
  targetStatus: AIModelStatus,
  signal?: AbortSignal
): Promise<AIModel> {
  const body: AIModelStatusPatch = { status: targetStatus };
  return apiPatchWithFallback<AIModelStatusPatch, AIModel>(
    `/admin/ai-models/${encodeURIComponent(modelId)}/status`,
    body,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const found = state.aiModels.find((m) => m.id === modelId);
      if (!found) {
        throw new ApiClientError(
          404,
          'MODEL_NOT_FOUND',
          'Không tìm thấy mô hình AI.'
        );
      }
      if (targetStatus === 'active') {
        const labels = state.aiLabels.filter((l) => l.model_id === modelId);
        if (labels.length < 20) {
          throw new ApiClientError(
            400,
            'MODEL_NOT_ACTIVATABLE',
            'Mô hình phải có đủ ánh xạ lớp nguyên liệu hợp lệ trước khi kích hoạt (BR-02).'
          );
        }
        state.aiModels.forEach((m) => {
          if (m.id !== modelId && m.status === 'active') {
            m.status = 'archived';
          }
        });
      }
      found.status = targetStatus;
      appendMockAudit(
        state,
        actorId,
        `SET_AI_MODEL_STATUS_${targetStatus.toUpperCase()}`,
        'ai_models',
        modelId
      );
      return { ...found };
    },
    signal
  );
}

export async function listAdminAILabels(
  modelId?: string,
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAILabels> {
  return apiGetWithFallback<PagedAILabels>(
    '/admin/ai-labels',
    { model_id: modelId || undefined, limit, offset },
    () => {
      requireMockAdminActorId();
      const state = getMockAdminState();
      const filtered = modelId
        ? state.aiLabels.filter((l) => l.model_id === modelId)
        : state.aiLabels;
      const sorted = [...filtered].sort(
        (a, b) => a.class_index - b.class_index
      );
      return {
        items: sorted.slice(offset, offset + limit),
        total: sorted.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function createAdminAILabel(
  payload: AILabelCreate,
  signal?: AbortSignal
): Promise<AILabel> {
  return apiPostWithFallback<AILabelCreate, AILabel>(
    '/admin/ai-labels',
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const model = state.aiModels.find((m) => m.id === payload.model_id);
      if (!model) {
        throw new ApiClientError(
          404,
          'MODEL_NOT_FOUND',
          'Không tìm thấy mô hình AI.'
        );
      }
      if (model.status !== 'draft') {
        throw new ApiClientError(
          400,
          'MODEL_IMMUTABLE',
          'Chỉ được thêm hoặc chỉnh sửa ánh xạ nhãn trên mô hình ở trạng thái draft (TC-42).'
        );
      }
      const ing = state.ingredients.find((i) => i.id === payload.ingredient_id);
      if (!ing || !ing.is_active || ing.category === 'pantry') {
        throw new ApiClientError(
          400,
          'INVALID_LABEL_MAPPING',
          'Nhãn AI chỉ được ánh xạ tới nguyên liệu thực phẩm đang hoạt động và không thuộc nhóm gia vị cơ bản (TC-44).'
        );
      }
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `55555555-5555-4555-8555-${String(Date.now()).slice(-12).padStart(12, '0')}`;
      const created: AILabel = {
        id,
        model_id: payload.model_id,
        class_index: payload.class_index,
        class_name: payload.class_name.trim(),
        ingredient_id: payload.ingredient_id,
      };
      state.aiLabels.push(created);
      appendMockAudit(state, actorId, 'CREATE_AI_LABEL', 'ai_labels', id);
      return created;
    },
    signal
  );
}

export async function patchAdminAILabel(
  labelId: string,
  payload: AILabelPatch,
  signal?: AbortSignal
): Promise<AILabel> {
  return apiPatchWithFallback<AILabelPatch, AILabel>(
    `/admin/ai-labels/${encodeURIComponent(labelId)}`,
    payload,
    () => {
      const actorId = requireMockAdminActorId();
      const state = getMockAdminState();
      const label = state.aiLabels.find((l) => l.id === labelId);
      if (!label) {
        throw new ApiClientError(
          404,
          'LABEL_NOT_FOUND',
          'Không tìm thấy ánh xạ nhãn.'
        );
      }
      const model = state.aiModels.find((m) => m.id === label.model_id);
      if (model?.status !== 'draft') {
        throw new ApiClientError(
          400,
          'MODEL_IMMUTABLE',
          'Không được chỉnh sửa ánh xạ nhãn trên mô hình đang active hoặc archived (TC-42).'
        );
      }
      const ing = state.ingredients.find((i) => i.id === payload.ingredient_id);
      if (!ing || !ing.is_active || ing.category === 'pantry') {
        throw new ApiClientError(
          400,
          'INVALID_LABEL_MAPPING',
          'Nguyên liệu đích phải đang hoạt động và không thuộc nhóm gia vị cơ bản (TC-44).'
        );
      }
      label.ingredient_id = payload.ingredient_id;
      appendMockAudit(state, actorId, 'UPDATE_AI_LABEL', 'ai_labels', labelId);
      return { ...label };
    },
    signal
  );
}

/* ============================================================================
   4. Admin Audit Logs
   ============================================================================ */

export async function listAdminAuditLogs(
  limit = 30,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAuditLogs> {
  return apiGetWithFallback<PagedAuditLogs>(
    '/admin/audit-logs',
    { limit, offset },
    () => {
      requireMockAdminActorId();
      const state = getMockAdminState();
      return {
        items: state.auditLogs.slice(offset, offset + limit),
        total: state.auditLogs.length,
        limit,
        offset,
      };
    },
    signal
  );
}
