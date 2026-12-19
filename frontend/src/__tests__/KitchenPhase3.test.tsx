import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import * as ingredientsApi from '../shared/api/ingredientsApi';
import * as recommendations from '../shared/api/recommendationsApi';
import * as preferences from '../shared/api/preferencesApi';
import { MOCK_PANTRY_INGREDIENTS } from '../shared/api/mockData';
import { listScanSessions, resetMockUserFeaturesStore } from '../shared/api/userFeaturesApi';
import { Ingredient, RecommendResponse, UserPreferencesView } from '../shared/api/types';
import { useKitchenDraft } from '../shared/utils/useKitchenDraft';

beforeEach(() => {
  import.meta.env.VITE_API_MOCK_MODE = 'true';
  window.sessionStorage.clear();
  window.localStorage?.clear?.();
  resetMockUserFeaturesStore();
  window.history.replaceState(null, '', '/?tab=kitchen');
});
afterEach(() => vi.restoreAllMocks());

it('retains ingredients outside the first catalog page and remaps main ingredient IDs together', async () => {
  const tofu: Ingredient = {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'dau-hu', name_vi: 'Đậu hũ', category: 'protein', is_active: true,
  };
  const oldTofu = { ...tofu, id: '11111111-1111-4111-8111-000000000001' };
  const yam: Ingredient = {
    id: '11111111-1111-4111-8111-111111111999',
    slug: 'khoai-mo', name_vi: 'Khoai mỡ', category: 'vegetable', is_active: true,
  };
  window.sessionStorage.setItem('foodvision_kitchen_draft_v1', JSON.stringify({
    selectedIngredients: [oldTofu, yam],
    mainIngredientIds: [oldTofu.id, yam.id],
  }));
  vi.spyOn(ingredientsApi, 'searchMainIngredients').mockResolvedValue({
    items: [tofu], total: 51, offset: 0, limit: 50,
  });

  const { result } = renderHook(() => useKitchenDraft());

  await waitFor(() => {
    expect(result.current.selectedIngredients).toEqual([tofu, yam]);
    expect(result.current.mainIngredientIds).toEqual([tofu.id, yam.id]);
  });
  expect(JSON.parse(window.sessionStorage.getItem('foodvision_kitchen_draft_v1')!)).toMatchObject({
    mainIngredientIds: [tofu.id, yam.id],
  });
});

it('browses and searches 55 selected ingredients without trimming the recommendation payload', async () => {
  const user = userEvent.setup();
  const extras = Array.from({ length: 54 }, (_, index): Ingredient => ({
    id: `11111111-1111-4111-8111-${String(index + 1).padStart(12, '0')}`,
    slug: `nguyen-lieu-${index + 1}`,
    name_vi: `Nguyên liệu ${index + 1}`,
    category: 'vegetable',
    is_active: true,
  }));
  const tofu: Ingredient = {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'dau-hu', name_vi: 'Đậu hũ', category: 'protein', is_active: true,
  };
  const selected = [...extras, tofu];
  const allIds = selected.map((item) => item.id);
  window.sessionStorage.setItem('foodvision_kitchen_draft_v1', JSON.stringify({
    selectedIngredients: selected,
  }));
  vi.spyOn(ingredientsApi, 'searchMainIngredients').mockResolvedValue({
    items: selected.slice(0, 50), total: 55, offset: 0, limit: 50,
  });
  const requests = vi.spyOn(recommendations, 'postRecommendations').mockResolvedValue({
    items: [], total: 0, limit: 20,
  });

  render(<App />);
  await user.click(
    await screen.findByTestId('floating-basket-open-btn', {}, { timeout: 4000 })
  );
  const sheet = await screen.findByTestId('basket-sheet');
  const selection = within(within(sheet).getByRole('region', { name: 'Nguyên liệu đã chọn' }));
  expect(selection.getAllByRole('listitem')).toHaveLength(55);

  const search = within(sheet).getByRole('searchbox');
  await user.type(search, 'xyz');
  expect(selection.getByText('Không có nguyên liệu khớp trong giỏ.')).toBeInTheDocument();
  await user.clear(search);
  expect(selection.getAllByRole('listitem')).toHaveLength(55);
  await user.type(search, 'dau phu');
  expect(selection.getByRole('listitem')).toHaveTextContent('Đậu hũ');
  await user.click(selection.getByRole('button', { name: 'Ưu tiên dùng Đậu hũ' }));
  expect(requests).not.toHaveBeenCalled();
  await user.click(within(sheet).getByTestId('basket-sheet-find-recipes'));

  await waitFor(() => expect(requests.mock.lastCall?.[0]).toMatchObject({
    ingredient_ids: allIds,
    main_ingredient_ids: [tofu.id],
  }));

  await user.click(screen.getByTestId('floating-basket-open-btn'));
  await user.click(await screen.findByTestId('basket-sheet-clear-all'));
  await user.click(await screen.findByTestId('confirm-clear-basket-btn'));
  expect(await screen.findByTestId('island-undo-banner')).toHaveTextContent('Đã xóa 55 nguyên liệu');
  expect(screen.getByTestId('floating-basket-dock')).toHaveAttribute('data-island-state', 'undo-pill');
  await user.click(screen.getByTestId('island-undo-btn'));
  await user.click(screen.getByTestId('floating-basket-open-btn'));
  expect(within(await screen.findByTestId('basket-sheet')).getAllByRole('listitem')).toHaveLength(55);
  expect(requests).toHaveBeenCalledTimes(1);
  await user.click(screen.getByTestId('basket-sheet-find-recipes'));
  await waitFor(() => expect(requests).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(requests.mock.lastCall?.[0]).toMatchObject({
    ingredient_ids: allIds,
    main_ingredient_ids: [tofu.id],
  }));
});

it('applies and persists selected cooking time preset, and clears it when switched back to flexible', async () => {
  const user = userEvent.setup();
  const requests = vi.spyOn(recommendations, 'postRecommendations');
  const latest = () => requests.mock.calls[requests.mock.calls.length - 1]?.[0];
  render(<App />);
  await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
  await user.click(screen.getByTestId('kitchen-options-btn'));
  await user.click(await screen.findByTestId('desired-time-preset-30'));
  await user.click(screen.getByTestId('cook-options-done-btn'));
  expect(requests).not.toHaveBeenCalled();
  await user.click(screen.getByTestId('kitchen-find-recipes'));
  await waitFor(() => {
    expect(latest()).toMatchObject({ desired_hours: .5 });
    expect(latest()?.max_total_minutes).toBeNull();
  });
  expect(JSON.parse(window.sessionStorage.getItem('foodvision_kitchen_draft_v1')!)).toMatchObject({ desiredMinutes: 30 });
  await user.click(screen.getByTestId('results-cook-options-btn'));
  await user.click(screen.getByTestId('desired-time-preset-flexible'));
  await user.click(screen.getByTestId('cook-options-done-btn'));
  expect(screen.queryByTestId('kitchen-find-recipes')).not.toBeInTheDocument();
  expect(await screen.findByTestId('recommend-studio-grid')).toBeInTheDocument();
  expect(requests).toHaveBeenCalledTimes(2);
  await waitFor(() => expect(latest()).toMatchObject({ desired_hours: 100 }));
  expect(JSON.parse(window.sessionStorage.getItem('foodvision_kitchen_draft_v1')!)).toMatchObject({ desiredMinutes: null });
});

it('cancels an in-flight search when the selection changes and waits for another submit', async () => {
  const user = userEvent.setup();
  const response: RecommendResponse = { items: [], total: 0, limit: 20 };
  let completeRequest!: (result: RecommendResponse) => void;
  const pendingRequest = new Promise<RecommendResponse>((resolve) => { completeRequest = resolve; });
  const requests = vi.spyOn(recommendations, 'postRecommendations')
    .mockReturnValueOnce(pendingRequest)
    .mockResolvedValueOnce(response);

  render(<App />);
  await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
  await user.click(screen.getByTestId('kitchen-find-recipes'));
  await waitFor(() => expect(requests).toHaveBeenCalledTimes(1));

  // Return to selection gallery and add a second ingredient while the first search is still in flight
  await user.click(screen.getByTestId('floating-basket-pick-more-cta'));
  await user.click(await screen.findByTestId('ingredient-card-ca-chua'));
  expect(requests.mock.calls[0][1]?.aborted).toBe(true);
  await act(async () => completeRequest(response));
  expect(screen.queryByTestId('recommendations-empty-state')).not.toBeInTheDocument();
  expect(requests).toHaveBeenCalledTimes(1);

  await user.click(screen.getByTestId('kitchen-find-recipes'));
  expect(await screen.findByTestId('recommendations-empty-state')).toBeInTheDocument();
  expect(requests.mock.lastCall?.[0].ingredient_ids).toHaveLength(2);
});

it('merges confirmed image ingredients with the existing kitchen and keeps it when a later scan is cancelled', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByTestId('ingredient-card-trung-ga'));
  await user.click(await screen.findByTestId('kitchen-camera-mode-tab'));
  await user.upload(await screen.findByTestId('vision-file-input'), await readScanFile('basket-hitl'));
  await user.click(await screen.findByTestId('hitl-apply-btn'));
  await user.click(screen.getByTestId('floating-basket-open-btn'));
  expect(await screen.findByTestId('selected-chip-trung-ga')).toBeInTheDocument();
  expect(screen.getByTestId('selected-chip-ca-chua')).toBeInTheDocument();
  expect(screen.getByTestId('selected-chip-dau-hu')).toBeInTheDocument();
  expect(screen.queryByTestId('selected-chip-dua-leo')).not.toBeInTheDocument();
  await user.click(screen.getByTestId('basket-sheet-scan-more'));
  await user.click(screen.getByRole('button', { name: 'Đóng hộp thoại quét ảnh' }));
  await user.click(screen.getByTestId('floating-basket-open-btn'));
  expect(await screen.findByTestId('selected-chip-trung-ga')).toBeInTheDocument();
  expect(screen.getAllByTestId('selected-chip-ca-chua')).toHaveLength(1);
});

async function signInFromKitchen(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByTestId('open-navigation-drawer'));
  await user.click(screen.getByTestId('drawer-open-auth-btn'));
  await user.click(screen.getByTestId('dev-login-user-a'));
  await waitFor(() => expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument());
}

it.each([false, true])('links recommendations to history only for scan-only ingredients (mixed: %s)', async (mixed) => {
  const user = userEvent.setup();
  const requests = vi.spyOn(recommendations, 'postRecommendations').mockResolvedValue({
    items: [], total: 0, limit: 20,
  });
  render(<App />);
  await signInFromKitchen(user);
  if (mixed) await user.click(await screen.findByTestId('ingredient-card-trung-ga'));
  await user.click(await screen.findByTestId('kitchen-camera-mode-tab'));
  await user.click(await screen.findByTestId('vision-save-history-toggle'));
  await user.upload(await screen.findByTestId('vision-file-input'), await readScanFile('basket-hitl'));
  await user.click(await screen.findByTestId('hitl-apply-btn'));
  const history = await listScanSessions();
  expect(history.items).toHaveLength(1);

  await user.click(screen.getByTestId('kitchen-find-recipes'));
  await waitFor(() => expect(requests).toHaveBeenCalledTimes(1));
  const payload = requests.mock.calls[0][0];
  expect(payload.ingredient_ids).toHaveLength(mixed ? 3 : 2);
  expect(payload.scan_id).toBe(mixed ? undefined : history.items[0].id);
});

it('keeps a manually excluded spice when the saved profile arrives late', async () => {
  const user = userEvent.setup();
  let resolveProfile!: (value: UserPreferencesView) => void;
  const profile = new Promise<UserPreferencesView>((resolve) => { resolveProfile = resolve; });
  const getProfile = vi.spyOn(preferences, 'getMyPreferences').mockReturnValue(profile);
  const requests = vi.spyOn(recommendations, 'postRecommendations').mockResolvedValue({
    items: [], total: 0, limit: 20,
  });
  render(<App />);
  await signInFromKitchen(user);
  await waitFor(() => expect(getProfile).toHaveBeenCalled());
  await user.click(await screen.findByTestId('kitchen-options-btn'));
  const spice = MOCK_PANTRY_INGREDIENTS[0];
  const checkbox = within(await screen.findByTestId('pantry-toggle-' + spice.slug)).getByRole('checkbox');
  expect(checkbox).toBeChecked();
  await user.click(checkbox);
  expect(checkbox).not.toBeChecked();

  await act(async () => resolveProfile({
    user_id: '00000000-0000-4000-8000-0000000000a1',
    allergic_ingredient_ids: [],
    kitchen_spice_ids: MOCK_PANTRY_INGREDIENTS.map(({ id }) => id),
    favorite_ingredient_ids: [],
    updated_at: '2026-12-04T12:00:00Z',
  }));
  expect(checkbox).not.toBeChecked();
  await user.click(screen.getByTestId('cook-options-done-btn'));
  await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
  await user.click(screen.getByTestId('kitchen-find-recipes'));
  await waitFor(() => expect(requests.mock.lastCall?.[0].excluded_pantry_ids).toEqual([spice.id]));
});
import { readScanFile } from '../test/scanFiles';
