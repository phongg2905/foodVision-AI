import {
  ApiClientError,
  apiGetWithFallback,
  apiPutWithFallback,
  getRegisteredAccessToken,
} from './client';
import { UserPreferencesUpdate, UserPreferencesView } from './types';

const mockPreferencesByToken = new Map<string, UserPreferencesView>();

function extractMockUserId(token: string): string {
  if (token.startsWith('user:')) {
    return token.slice('user:'.length).trim();
  }
  return '00000000-0000-4000-8000-0000000000a1';
}

async function getOrInitMockPreferences(): Promise<UserPreferencesView> {
  const token = getRegisteredAccessToken();
  if (!token) {
    throw new ApiClientError(
      401,
      'UNAUTHORIZED',
      'Vui lòng đăng nhập để quản lý hồ sơ vị giác và dị ứng cá nhân.'
    );
  }
  const existing = mockPreferencesByToken.get(token);
  if (existing) {
    return existing;
  }
  const { MOCK_PANTRY_INGREDIENTS } = await import('./mockData');
  const initial: UserPreferencesView = {
    user_id: extractMockUserId(token),
    allergic_ingredient_ids: [],
    kitchen_spice_ids: MOCK_PANTRY_INGREDIENTS.filter((p) => p.is_active).map(
      (p) => p.id
    ),
    favorite_ingredient_ids: [],
    excluded_allergen_ids: [],
    available_equipment: null,
    updated_at: null,
  };
  mockPreferencesByToken.set(token, initial);
  return initial;
}

export function resetMockPreferencesStore(): void {
  mockPreferencesByToken.clear();
}

function uniqueUuidList(values: string[] | undefined): string[] | undefined {
  if (values === undefined) return undefined;
  return Array.from(
    new Set(values.map((id) => id.trim()).filter((id) => id.length > 0))
  );
}

export async function getMyPreferences(
  signal?: AbortSignal
): Promise<UserPreferencesView> {
  return apiGetWithFallback<UserPreferencesView>(
    '/preferences',
    {},
    async () => ({ ...(await getOrInitMockPreferences()) }),
    signal
  );
}

export async function updateMyPreferences(
  input: UserPreferencesUpdate,
  signal?: AbortSignal
): Promise<UserPreferencesView> {
  const payload: UserPreferencesUpdate = {};
  if (input.allergic_ingredient_ids !== undefined) {
    payload.allergic_ingredient_ids = uniqueUuidList(
      input.allergic_ingredient_ids
    );
  }
  if (input.kitchen_spice_ids !== undefined) {
    payload.kitchen_spice_ids = uniqueUuidList(input.kitchen_spice_ids);
  }
  if (input.favorite_ingredient_ids !== undefined) {
    payload.favorite_ingredient_ids = uniqueUuidList(
      input.favorite_ingredient_ids
    );
  }

  if (input.excluded_allergen_ids !== undefined) {
    payload.excluded_allergen_ids = [...new Set(input.excluded_allergen_ids)];
  }
  if (input.available_equipment !== undefined) {
    payload.available_equipment = input.available_equipment === null
      ? null
      : uniqueUuidList(input.available_equipment);
  }

  return apiPutWithFallback<UserPreferencesUpdate, UserPreferencesView>(
    '/preferences',
    payload,
    async () => {
      const current = await getOrInitMockPreferences();
      const token = getRegisteredAccessToken()!;
      const updated: UserPreferencesView = {
        user_id: current.user_id,
        allergic_ingredient_ids:
          payload.allergic_ingredient_ids ?? current.allergic_ingredient_ids,
        kitchen_spice_ids:
          payload.kitchen_spice_ids ?? current.kitchen_spice_ids,
        favorite_ingredient_ids:
          payload.favorite_ingredient_ids ?? current.favorite_ingredient_ids,
        excluded_allergen_ids: payload.excluded_allergen_ids ?? current.excluded_allergen_ids,
        available_equipment: payload.available_equipment === undefined
          ? current.available_equipment
          : payload.available_equipment,
        updated_at: new Date().toISOString(),
      };
      mockPreferencesByToken.set(token, updated);
      return { ...updated };
    },
    signal
  );
}
