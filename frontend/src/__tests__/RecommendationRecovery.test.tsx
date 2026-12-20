import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { byBasketUsage, findBasketAddition } from '../features/recommend/basketSuggestions';
import { afterEach, expect, it, vi } from 'vitest';
import { RecommendationResultsView } from '../features/recommend/RecommendationResultsView';
import { MOCK_ALL_INGREDIENTS, MOCK_MAIN_INGREDIENTS } from '../shared/api/mockData';
import * as api from '../shared/api/recommendationsApi';
import { RecommendResponse } from '../shared/api/types';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it('preserves explicit constraints through JSON serialization and omits absent preferences', async () => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'false');
  const send = vi.fn(async (_url: string, options: RequestInit) => {
    expect(options.method).toBe('POST');
    return new Response(JSON.stringify({ items: [], total: 0, limit: 20 }), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', send);
  const base = { ingredient_ids: [MOCK_MAIN_INGREDIENTS[0].id] };
  await api.postRecommendations({ ...base, excluded_allergen_ids: ['soy', 'soy'],
    available_equipment: ['pan', 'pan'], allow_substitutions: true,
    missing_ingredient_ids: [MOCK_MAIN_INGREDIENTS[1].id] });
  expect(JSON.parse(String(send.mock.calls[0][1].body))).toMatchObject({
    excluded_allergen_ids: ['soy'], available_equipment: ['pan'], allow_substitutions: true,
    missing_ingredient_ids: [MOCK_MAIN_INGREDIENTS[1].id],
  });
  await api.postRecommendations(base);
  const body = JSON.parse(String(send.mock.calls[1][1].body));
  expect(body).not.toHaveProperty('excluded_allergen_ids');
  expect(body).not.toHaveProperty('available_equipment');
});

it('summarizes only eligible one-ingredient gaps and preserves ranking on ties', () => {
  const [one, two, extra] = MOCK_MAIN_INGREDIENTS;
  const sample = api.computeMockRecommendations({ ingredient_ids: [one.id] }).items[0];
  const missing = { ...sample, availability: 'missing' as const, reasoning_status: 'UNKNOWN' as const,
    missing_required_ingredient_ids: [extra.id], matched_ingredient_ids: [one.id, one.id] };
  const other = { ...missing, recipe: { ...sample.recipe, id: 'other' }, matched_ingredient_ids: [one.id, two.id] };
  const confirmed = { ...missing, recipe: { ...sample.recipe, id: 'absent' }, reasoning_status: 'MISSING_CONFIRMED' as const };
  const many = { ...missing, missing_required_ingredient_ids: [one.id, two.id] };
  expect(findBasketAddition([missing, missing, other, confirmed, many], MOCK_ALL_INGREDIENTS, new Set()))
    .toEqual({ ingredient: extra, count: 2 });
  expect(findBasketAddition([missing], MOCK_ALL_INGREDIENTS, new Set([extra.id]))).toBeUndefined();
  expect(findBasketAddition([missing], [], new Set())).toBeUndefined();
  expect(byBasketUsage([missing, confirmed, other], new Set([one.id, two.id]))).toEqual([other, missing, confirmed]);
});

it('only adds a suggested item on confirmation and sorts without another request', async () => {
  const selected = MOCK_MAIN_INGREDIENTS.filter(item => item.slug === 'ca-chua');
  const tofu = MOCK_MAIN_INGREDIENTS.find(item => item.slug === 'dau-hu')!;
  const response = api.computeMockRecommendations({ ingredient_ids: [selected[0].id] });
  const item = response.items[0];
  const requests = vi.spyOn(api, 'postRecommendations').mockResolvedValue({
    ...response, items: [{ ...item, availability: 'missing', reasoning_status: 'UNKNOWN',
      missing_required_ingredient_ids: [tofu.id] }],
  });
  const add = vi.fn();
  render(<RecommendationResultsView embeddedInStudio selectedIngredients={selected}
    knownCatalogIngredients={MOCK_ALL_INGREDIENTS} excludedPantryIds={[]} mainIngredientIds={[]}
    desiredMinutes={null} onMainIngredientIdsChange={vi.fn()} onDesiredMinutesChange={vi.fn()}
    onBackToKitchen={vi.fn()} onSelectRecipe={vi.fn()} onAddIngredient={add} />);
  await screen.findByTestId('basket-add-suggestion');
  fireEvent.click(screen.getByLabelText('Dùng nhiều nguyên liệu trong giỏ'));
  expect(requests).toHaveBeenCalledTimes(1);
  expect(add).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId('basket-add-suggestion'));
  expect(add).toHaveBeenCalledWith(tofu);
});

it('hides old recommendations immediately when avoidance rules change, including when the new request fails', async () => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  const selected = MOCK_MAIN_INGREDIENTS.filter((item) => ['dau-hu', 'ca-chua'].includes(item.slug));
  const response = await api.postRecommendations({ ingredient_ids: selected.map((item) => item.id), include_missing: true });
  expect(response.items.length).toBeGreaterThan(0);
  let reject!: (error: Error) => void;
  const request = new Promise<RecommendResponse>((_, no) => { reject = no; });
  vi.spyOn(api, 'postRecommendations').mockResolvedValueOnce(response).mockReturnValueOnce(request);
  const props = { selectedIngredients: selected, knownCatalogIngredients: MOCK_ALL_INGREDIENTS,
    excludedPantryIds: [], mainIngredientIds: [], desiredMinutes: null,
    onMainIngredientIdsChange: vi.fn(), onDesiredMinutesChange: vi.fn(), onBackToKitchen: vi.fn(), onSelectRecipe: vi.fn() };
  const { rerender } = render(<RecommendationResultsView {...props} allergicIngredientIds={[]} />);
  const cardId = `recommendation-card-${response.items[0].recipe.slug}`;
  await screen.findByTestId(cardId);
  rerender(<RecommendationResultsView {...props} allergicIngredientIds={[selected[0].id]} />);
  expect(screen.queryByTestId(cardId)).not.toBeInTheDocument();
  await act(async () => reject(new Error('offline')));
  await waitFor(() => expect(screen.getByTestId('recommendations-error-alert')).toHaveTextContent('offline'));
  expect(screen.queryByTestId(cardId)).not.toBeInTheDocument();
  expect(screen.queryByTestId('recommendations-empty-state')).not.toBeInTheDocument();
});
