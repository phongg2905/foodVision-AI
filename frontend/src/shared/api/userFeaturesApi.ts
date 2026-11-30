import {
  apiDeleteWithFallback,
  apiGetWithFallback,
  apiPostWithFallback,
  apiPutWithFallback,
} from './client';
import { MOCK_PANTRY_INGREDIENTS, MOCK_RECIPES } from './mockData';
import {
  FavoriteView,
  FeedbackCreate,
  FeedbackView,
  PagedFavorites,
  PagedScanSessions,
  PersonalizationStateView,
  UserPreferencesUpdate,
  UserPreferencesView,
} from './types';

let mockPrefs: UserPreferencesView = {
  user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  allergic_ingredient_ids: [],
  kitchen_spice_ids: MOCK_PANTRY_INGREDIENTS.map((i) => i.id),
  favorite_ingredient_ids: [],
  excluded_allergen_ids: [],
  available_equipment: null,
  updated_at: null,
};

const mockFavoritesMap = new Map<string, FavoriteView>();
let mockFeedbackCount = 0;

export async function getUserPreferences(
  signal?: AbortSignal
): Promise<UserPreferencesView> {
  return apiGetWithFallback<UserPreferencesView>(
    '/preferences',
    {},
    () => ({ ...mockPrefs }),
    signal
  );
}

export async function updateUserPreferences(
  payload: UserPreferencesUpdate,
  signal?: AbortSignal
): Promise<UserPreferencesView> {
  return apiPutWithFallback<UserPreferencesUpdate, UserPreferencesView>(
    '/preferences',
    payload,
    () => {
      mockPrefs = {
        ...mockPrefs,
        ...(payload.allergic_ingredient_ids !== undefined
          ? { allergic_ingredient_ids: payload.allergic_ingredient_ids }
          : {}),
        ...(payload.kitchen_spice_ids !== undefined
          ? { kitchen_spice_ids: payload.kitchen_spice_ids }
          : {}),
        ...(payload.favorite_ingredient_ids !== undefined
          ? { favorite_ingredient_ids: payload.favorite_ingredient_ids }
          : {}),
        ...(payload.excluded_allergen_ids !== undefined
          ? { excluded_allergen_ids: payload.excluded_allergen_ids }
          : {}),
        ...(payload.available_equipment !== undefined
          ? { available_equipment: payload.available_equipment }
          : {}),
        updated_at: new Date().toISOString(),
      };
      return { ...mockPrefs };
    },
    signal
  );
}

export async function listUserFavorites(
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedFavorites> {
  return apiGetWithFallback<PagedFavorites>(
    '/favorites',
    { limit, offset },
    () => {
      const items = Array.from(mockFavoritesMap.values());
      return {
        items: items.slice(offset, offset + limit),
        total: items.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function addUserFavorite(
  recipeId: string,
  signal?: AbortSignal
): Promise<FavoriteView> {
  return apiPostWithFallback<{ recipe_id: string }, FavoriteView>(
    '/favorites',
    { recipe_id: recipeId },
    () => {
      const existing = mockFavoritesMap.get(recipeId);
      if (existing) return existing;
      const summary =
        MOCK_RECIPES.find((r) => r.id === recipeId) ?? MOCK_RECIPES[0];
      const created: FavoriteView = {
        recipe_id: recipeId,
        created_at: new Date().toISOString(),
        recipe: summary,
      };
      mockFavoritesMap.set(recipeId, created);
      mockFeedbackCount += 1;
      return created;
    },
    signal
  );
}

export async function removeUserFavorite(
  recipeId: string,
  signal?: AbortSignal
): Promise<void> {
  return apiDeleteWithFallback<void>(
    `/favorites/${encodeURIComponent(recipeId)}`,
    () => {
      mockFavoritesMap.delete(recipeId);
    },
    signal
  );
}

export async function submitRecipeFeedback(
  payload: FeedbackCreate,
  signal?: AbortSignal
): Promise<FeedbackView> {
  return apiPostWithFallback<FeedbackCreate, FeedbackView>(
    '/feedback',
    payload,
    () => {
      if (payload.rating !== 3) {
        mockFeedbackCount += 1;
      }
      return {
        id: `fb-${Date.now()}`,
        recipe_id: payload.recipe_id,
        rating: payload.rating,
        created_at: new Date().toISOString(),
      };
    },
    signal
  );
}

export async function listUserScanSessions(
  limit = 20,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedScanSessions> {
  return apiGetWithFallback<PagedScanSessions>(
    '/scan-sessions',
    { limit, offset },
    () => ({ items: [], total: 0, limit, offset }),
    signal
  );
}

export async function deleteUserScanSession(
  scanId: string,
  signal?: AbortSignal
): Promise<void> {
  return apiDeleteWithFallback<void>(
    `/scan-sessions/${encodeURIComponent(scanId)}`,
    () => undefined,
    signal
  );
}

export async function getPersonalizationState(
  signal?: AbortSignal
): Promise<PersonalizationStateView> {
  return apiGetWithFallback<PersonalizationStateView>(
    '/personalization/state',
    {},
    () => ({
      user_id: mockPrefs.user_id,
      personalization_enabled: true,
      feedback_count: mockFeedbackCount,
      is_cold_start: mockFeedbackCount < 5,
      effective_lambda:
        mockFeedbackCount < 5
          ? 0
          : Math.min(0.25, ((mockFeedbackCount - 4) / 21) * 0.25),
      model_version: 'fv-lr-pers-v1.0',
      schema_version: 'lr-feature-v1.0',
      theta_by_feature: {},
      updated_at: new Date().toISOString(),
    }),
    signal
  );
}

export async function resetPersonalizationState(
  signal?: AbortSignal
): Promise<PersonalizationStateView> {
  return apiDeleteWithFallback<PersonalizationStateView>(
    '/personalization/state',
    () => {
      mockFeedbackCount = 0;
      return {
        user_id: mockPrefs.user_id,
        personalization_enabled: true,
        feedback_count: 0,
        is_cold_start: true,
        effective_lambda: 0,
        model_version: 'fv-lr-pers-v1.0',
        schema_version: 'lr-feature-v1.0',
        theta_by_feature: {},
        updated_at: new Date().toISOString(),
      };
    },
    signal
  );
}

export async function seedDemoPersonalization(
  signal?: AbortSignal
): Promise<PersonalizationStateView> {
  const demoSignals: Array<{ recipeId: string; rating: number }> = [
    { recipeId: '22222222-2222-4222-8222-222222222222', rating: 5 },
    { recipeId: '22222222-2222-4222-8222-222222222202', rating: 5 },
    { recipeId: '22222222-2222-4222-8222-222222222204', rating: 5 },
    { recipeId: '22222222-2222-4222-8222-222222222201', rating: 5 },
    { recipeId: '22222222-2222-4222-8222-222222222203', rating: 1 },
    { recipeId: '22222222-2222-4222-8222-222222222208', rating: 1 },
  ];
  for (const item of demoSignals) {
    await submitRecipeFeedback(
      { recipe_id: item.recipeId, rating: item.rating },
      signal
    );
  }
  return getPersonalizationState(signal);
}
