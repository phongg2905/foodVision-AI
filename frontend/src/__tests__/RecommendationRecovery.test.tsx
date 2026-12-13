import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RecommendationResultsView } from '../features/recommend/RecommendationResultsView';
import { MOCK_ALL_INGREDIENTS, MOCK_MAIN_INGREDIENTS } from '../shared/api/mockData';
import * as api from '../shared/api/recommendationsApi';
import { RecommendResponse } from '../shared/api/types';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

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
