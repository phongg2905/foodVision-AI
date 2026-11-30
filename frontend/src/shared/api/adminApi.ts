import {
  apiGetWithFallback,
  apiPatchWithFallback,
  apiPostWithFallback,
} from './client';
import { MOCK_RECIPES } from './mockData';
import {
  AdminAIModel,
  AdminRecipeView,
  NutritionTag,
  PagedAdminAIModels,
  PagedAdminAuditLogs,
  PagedAdminRecipes,
  PagedNutritionTags,
} from './types';

export async function listAdminRecipes(
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAdminRecipes> {
  return apiGetWithFallback<PagedAdminRecipes>(
    '/admin/recipes',
    { limit, offset },
    () => ({
      items: MOCK_RECIPES.slice(offset, offset + limit).map((r) => ({
        id: r.id,
        slug: r.slug,
        name_vi: r.name_vi,
        status: 'published' as const,
        updated_at: new Date().toISOString(),
      })),
      total: MOCK_RECIPES.length,
      limit,
      offset,
    }),
    signal
  );
}

export async function setAdminRecipeStatus(
  recipeId: string,
  status: 'draft' | 'published' | 'archived',
  signal?: AbortSignal
): Promise<AdminRecipeView> {
  return apiPostWithFallback<{ status: string }, AdminRecipeView>(
    `/admin/recipes/${encodeURIComponent(recipeId)}/status`,
    { status },
    () => ({
      id: recipeId,
      slug: recipeId,
      name_vi: 'Công thức',
      status,
      updated_at: new Date().toISOString(),
    }),
    signal
  );
}

export async function listAdminAIModels(
  limit = 20,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAdminAIModels> {
  return apiGetWithFallback<PagedAdminAIModels>(
    '/admin/ai-models',
    { limit, offset },
    () => ({
      items: [
        {
          id: '55555555-5555-4555-8555-555555555501',
          version: 'yolo11n-foodvision-v1.0',
          family: 'yolo11s',
          dataset_version: 'food-ingredients-v1.0',
          status: 'active',
          confidence_threshold: 0.25,
        },
      ],
      total: 1,
      limit,
      offset,
    }),
    signal
  );
}

export async function setAdminAIModelStatus(
  modelId: string,
  status: 'draft' | 'active' | 'archived',
  signal?: AbortSignal
): Promise<AdminAIModel> {
  return apiPostWithFallback<{ status: string }, AdminAIModel>(
    `/admin/ai-models/${encodeURIComponent(modelId)}/status`,
    { status },
    () => ({
      id: modelId,
      version: 'yolo11n-foodvision-v1.0',
      family: 'yolo11s',
      dataset_version: 'food-ingredients-v1.0',
      status,
      confidence_threshold: 0.25,
    }),
    signal
  );
}

export async function listAdminNutritionTags(
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedNutritionTags> {
  return apiGetWithFallback<PagedNutritionTags>(
    '/admin/nutrition-tags',
    { limit, offset },
    () => ({
      items: [
        {
          id: '33333333-3333-4333-8333-333333333301',
          code: 'HIGH_PROTEIN_PLANT',
          name_vi: 'Giàu đạm thực vật',
          description: 'Cung cấp protein thực vật lành mạnh từ họ đậu.',
          is_active: true,
        },
      ],
      total: 1,
      limit,
      offset,
    }),
    signal
  );
}

export async function patchAdminNutritionTag(
  tagId: string,
  isActive: boolean,
  signal?: AbortSignal
): Promise<NutritionTag> {
  return apiPatchWithFallback<{ is_active: boolean }, NutritionTag>(
    `/admin/nutrition-tags/${encodeURIComponent(tagId)}`,
    { is_active: isActive },
    () => ({
      id: tagId,
      code: 'TAG',
      name_vi: 'Nhãn dinh dưỡng',
      description: null,
      is_active: isActive,
    }),
    signal
  );
}

export async function listAdminAuditLogs(
  limit = 30,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedAdminAuditLogs> {
  return apiGetWithFallback<PagedAdminAuditLogs>(
    '/admin/audit-logs',
    { limit, offset },
    () => ({ items: [], total: 0, limit, offset }),
    signal
  );
}
