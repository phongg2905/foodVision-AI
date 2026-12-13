import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecipeCatalogView } from '../features/recipes/RecipeCatalogView';
import * as recipesApi from '../shared/api/recipesApi';
import { MOCK_RECIPES } from '../shared/api/mockData';
import { PagedRecipes } from '../shared/api/types';

afterEach(() => vi.restoreAllMocks());

describe('Catalog refresh recovery', () => {
  it('preserves loaded recipes on refresh failure and replaces them only after a successful retry', async () => {
    const first = MOCK_RECIPES[0];
    const second = MOCK_RECIPES.find((recipe) => recipe.id !== first.id)!;
    let rejectRefresh!: (error: Error) => void;
    const slow = new Promise<PagedRecipes>((_, reject) => { rejectRefresh = reject; });
    const api = vi.spyOn(recipesApi, 'listRecipes')
      .mockResolvedValueOnce({ items: [first], total: 1, limit: 12, offset: 0 })
      .mockReturnValueOnce(slow)
      .mockResolvedValueOnce({ items: [second], total: 1, limit: 12, offset: 0 });
    render(<RecipeCatalogView />);
    await screen.findByText(first.name_vi);
    fireEvent.click(screen.getByRole('button', { name: 'Món Âu' }));
    await waitFor(() => expect(api).toHaveBeenCalledTimes(2));
    expect(screen.getByText(first.name_vi)).toBeInTheDocument();
    expect(screen.getByText(/Danh sách trước vẫn hiển thị/)).toBeInTheDocument();
    await act(async () => rejectRefresh(new Error('Không kết nối được máy chủ.')));
    expect(screen.getByRole('alert')).toHaveTextContent('Không kết nối được');
    expect(screen.getByText(first.name_vi)).toBeInTheDocument();
    expect(screen.queryByTestId('recipes-empty-state')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử tải lại công thức' }));
    await screen.findByText(second.name_vi);
    expect(screen.queryByText(first.name_vi)).not.toBeInTheDocument();
  });

  it('aborts an obsolete filter request and ignores a late response', async () => {
    const first = MOCK_RECIPES[0];
    const second = MOCK_RECIPES[1];
    let resolveOld!: (page: PagedRecipes) => void;
    const old = new Promise<PagedRecipes>((resolve) => { resolveOld = resolve; });
    const api = vi.spyOn(recipesApi, 'listRecipes')
      .mockReturnValueOnce(old)
      .mockResolvedValueOnce({ items: [second], total: 1, limit: 12, offset: 0 });
    render(<RecipeCatalogView />);
    const oldSignal = api.mock.calls[0][1];
    fireEvent.click(screen.getByRole('button', { name: 'Món Âu' }));
    await screen.findByText(second.name_vi);
    expect(oldSignal?.aborted).toBe(true);
    await act(async () => resolveOld({ items: [first], total: 1, limit: 12, offset: 0 }));
    expect(screen.queryByText(first.name_vi)).not.toBeInTheDocument();
    expect(screen.getByText(second.name_vi)).toBeInTheDocument();
  });
});
