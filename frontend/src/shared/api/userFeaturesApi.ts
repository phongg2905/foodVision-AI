import {
  ApiClientError,
  apiDeleteWithFallback,
  apiGetWithFallback,
  apiPostWithFallback,
  getRegisteredAccessToken,
} from './client';
import {
  Detection,
  FavoriteCreate,
  FavoriteView,
  FeedbackCreate,
  FeedbackView,
  PagedFavorites,
  PagedScanSessions,
  PersonalizationStateView,
  RecipeSummary,
  ScanSessionDetail,
  ScanSessionSummary,
} from './types';

interface MockUserBucket {
  favorites: FavoriteView[];
  feedbacks: Array<
    FeedbackView & {
      scan_id: string | null;
      note: string | null;
    }
  >;
  scans: ScanSessionDetail[];
  learnedRecipeIds: Set<string>;
}

const mockStoreByToken = new Map<string, MockUserBucket>();

function requireMockBucket(): MockUserBucket {
  const token = getRegisteredAccessToken();
  if (!token) {
    throw new ApiClientError(
      401,
      'UNAUTHORIZED',
      'Vui lòng đăng nhập tài khoản để sử dụng tính năng cá nhân.'
    );
  }
  let bucket = mockStoreByToken.get(token);
  if (!bucket) {
    bucket = {
      favorites: [],
      feedbacks: [],
      scans: [],
      learnedRecipeIds: new Set(),
    };
    mockStoreByToken.set(token, bucket);
  }
  return bucket;
}

export function recordMockScanSession(
  modelVersion: string,
  detections: Detection[],
  confirmedIngredientIds: string[]
): string {
  const bucket = requireMockBucket();
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `88888888-8888-4888-8888-${String(Date.now()).slice(-12).padStart(12, '0')}`;
  bucket.scans.unshift({
    id,
    model_version: modelVersion,
    created_at: new Date().toISOString(),
    detections,
    confirmed_ingredient_ids: confirmedIngredientIds,
  });
  return id;
}

export function resetMockUserFeaturesStore(): void {
  mockStoreByToken.clear();
}

async function findMockRecipeSummary(recipeId: string): Promise<RecipeSummary> {
  const { MOCK_RECIPES } = await import('./mockData');
  const found = MOCK_RECIPES.find((item) => item.id === recipeId);
  if (found) {
    return {
      id: found.id,
      slug: found.slug,
      name_vi: found.name_vi,
      cuisine_code: found.cuisine_code,
      prep_minutes: found.prep_minutes,
      cook_minutes: found.cook_minutes,
      total_minutes: found.total_minutes,
      cover_image_url: found.cover_image_url,
    };
  }
  throw new ApiClientError(
    404,
    'RECIPE_NOT_FOUND',
    'Không tìm thấy công thức đã xuất bản.'
  );
}

export async function listFavorites(
  limit = 20,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedFavorites> {
  return apiGetWithFallback<PagedFavorites>(
    '/favorites',
    { limit, offset },
    () => {
      const bucket = requireMockBucket();
      return {
        items: bucket.favorites.slice(offset, offset + limit),
        total: bucket.favorites.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function addFavorite(
  recipeId: string,
  signal?: AbortSignal
): Promise<FavoriteView> {
  const payload: FavoriteCreate = { recipe_id: recipeId };
  return apiPostWithFallback<FavoriteCreate, FavoriteView>(
    '/favorites',
    payload,
    async () => {
      const bucket = requireMockBucket();
      const existing = bucket.favorites.find(
        (item) => item.recipe_id === recipeId
      );
      if (existing) {
        return existing;
      }
      const created: FavoriteView = {
        recipe_id: recipeId,
        created_at: new Date().toISOString(),
        recipe: await findMockRecipeSummary(recipeId),
      };
      bucket.favorites.unshift(created);
      return created;
    },
    signal
  );
}

export async function removeFavorite(
  recipeId: string,
  signal?: AbortSignal
): Promise<void> {
  return apiDeleteWithFallback(
    `/favorites/${encodeURIComponent(recipeId)}`,
    () => {
      const bucket = requireMockBucket();
      bucket.favorites = bucket.favorites.filter(
        (item) => item.recipe_id !== recipeId
      );
    },
    signal
  );
}

export async function submitRecipeFeedback(
  input: FeedbackCreate,
  signal?: AbortSignal
): Promise<FeedbackView> {
  const cleanNote = input.note?.trim() ? input.note.trim().slice(0, 500) : null;
  const payload: FeedbackCreate = {
    recipe_id: input.recipe_id,
    scan_id: input.scan_id ?? null,
    rating: Math.min(Math.max(Math.round(input.rating), 1), 5),
    note: cleanNote,
  };

  return apiPostWithFallback<FeedbackCreate, FeedbackView>(
    '/feedback',
    payload,
    () => {
      const bucket = requireMockBucket();
      if (payload.rating !== 3) bucket.learnedRecipeIds.add(payload.recipe_id);
      const existing = bucket.feedbacks.find(
        (fb) =>
          fb.recipe_id === payload.recipe_id &&
          (fb.scan_id ?? null) === (payload.scan_id ?? null)
      );
      if (existing) {
        existing.rating = payload.rating;
        existing.note = cleanNote;
        return {
          id: existing.id,
          recipe_id: existing.recipe_id,
          rating: existing.rating,
          created_at: existing.created_at,
        };
      }

      const createdId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `99999999-9999-4999-8999-${String(Date.now()).slice(-12).padStart(12, '0')}`;
      const record = {
        id: createdId,
        recipe_id: payload.recipe_id,
        scan_id: payload.scan_id ?? null,
        rating: payload.rating,
        note: cleanNote,
        created_at: new Date().toISOString(),
      };
      bucket.feedbacks.unshift(record);
      return {
        id: record.id,
        recipe_id: record.recipe_id,
        rating: record.rating,
        created_at: record.created_at,
      };
    },
    signal
  );
}

export async function listScanSessions(
  limit = 20,
  offset = 0,
  signal?: AbortSignal
): Promise<PagedScanSessions> {
  return apiGetWithFallback<PagedScanSessions>(
    '/scan-sessions',
    { limit, offset },
    () => {
      const bucket = requireMockBucket();
      const summaries: ScanSessionSummary[] = bucket.scans
        .slice(offset, offset + limit)
        .map((scan) => ({
          id: scan.id,
          model_version: scan.model_version,
          created_at: scan.created_at,
          ingredients_count: scan.confirmed_ingredient_ids.length,
        }));
      return {
        items: summaries,
        total: bucket.scans.length,
        limit,
        offset,
      };
    },
    signal
  );
}

export async function getScanSessionDetail(
  scanId: string,
  signal?: AbortSignal
): Promise<ScanSessionDetail> {
  return apiGetWithFallback<ScanSessionDetail>(
    `/scan-sessions/${encodeURIComponent(scanId)}`,
    {},
    () => {
      const bucket = requireMockBucket();
      const found = bucket.scans.find((item) => item.id === scanId);
      if (!found) {
        throw new ApiClientError(
          404,
          'SCAN_NOT_FOUND',
          'Không tìm thấy phiên quét hoặc phiên quét không thuộc tài khoản hiện tại.'
        );
      }
      return found;
    },
    signal
  );
}

export async function deleteScanSession(
  scanId: string,
  signal?: AbortSignal
): Promise<void> {
  return apiDeleteWithFallback(
    `/scan-sessions/${encodeURIComponent(scanId)}`,
    () => {
      const bucket = requireMockBucket();
      const idx = bucket.scans.findIndex((item) => item.id === scanId);
      if (idx === -1) {
        throw new ApiClientError(
          404,
          'SCAN_NOT_FOUND',
          'Không tìm thấy phiên quét cần xóa.'
        );
      }
      bucket.scans.splice(idx, 1);
      // ADR-012 / TC-47: Cascade xóa feedback gắn với scan_id, giữ nguyên feedback độc lập (scan_id = null)
      bucket.feedbacks = bucket.feedbacks.filter((fb) => fb.scan_id !== scanId);
    },
    signal
  );
}

export function getPersonalizationState(signal?: AbortSignal): Promise<PersonalizationStateView> {
  return apiGetWithFallback('/personalization/state', {}, () => {
    const feedbackCount = requireMockBucket().learnedRecipeIds.size;
    return {
      user_id: getRegisteredAccessToken()?.replace(/^user:/, '') ?? '',
      feedback_count: feedbackCount,
      is_cold_start: feedbackCount < 5,
      effective_lambda: feedbackCount < 5 ? 0 : Math.min(0.25, ((feedbackCount - 4) / 21) * 0.25),
      theta_by_feature: {},
    };
  }, signal);
}

export async function resetPersonalizationState(signal?: AbortSignal): Promise<PersonalizationStateView> {
  await apiDeleteWithFallback('/personalization/state', () => {
    requireMockBucket().learnedRecipeIds.clear();
  }, signal);
  return getPersonalizationState(signal);
}

export async function seedDemoPersonalization(signal?: AbortSignal): Promise<void> {
  await apiPostWithFallback('/personalization/demo-seed', {}, () => {
    requireMockBucket();
    if (getRegisteredAccessToken() !== 'user:00000000-0000-4000-8000-000000000001') {
      throw new ApiClientError(403, 'FORBIDDEN', 'Cần quyền quản trị để nạp dữ liệu demo.');
    }
    for (const suffix of ['a1', 'b2']) {
      const token = 'user:00000000-0000-4000-8000-0000000000' + suffix;
      const bucket = mockStoreByToken.get(token) ?? {
        favorites: [], feedbacks: [], scans: [], learnedRecipeIds: new Set<string>(),
      };
      bucket.learnedRecipeIds = new Set(Array.from({ length: 10 }, (_, index) => 'demo-' + index));
      mockStoreByToken.set(token, bucket);
    }
  }, signal);
}
