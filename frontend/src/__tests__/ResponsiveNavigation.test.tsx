import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { RecipePagination } from '../features/recipes/components/RecipePagination';
import { RecommendationResultsView } from '../features/recommend/RecommendationResultsView';
import { AdminCmsView } from '../features/admin/AdminCmsView';
import { MOCK_MAIN_INGREDIENTS } from '../shared/api/mockData';
import * as adminApi from '../shared/api/adminApi';

vi.mock('../features/auth/AuthContext', () => ({ useAuth: () => ({ user: { id: 'test-admin', displayName: 'Admin', email: 'admin@example.test' }, accessToken: 'test-token', isAuthenticated: true, openAuthModal: vi.fn(), signOut: vi.fn() }) }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

it('keeps pagination compact for a large catalog while retaining first, current and last pages', async () => {
  const change = vi.fn();
  render(<RecipePagination total={1200} limit={12} offset={588} onOffsetChange={change} />);
  const nav = screen.getByRole('navigation', { name: 'Phân trang danh sách công thức' });
  expect(within(nav).getAllByRole('button').length).toBeLessThanOrEqual(7);
  expect(screen.getByRole('button', { name: 'Trang 50' })).toHaveAttribute('aria-current', 'page');
  await userEvent.click(screen.getByRole('button', { name: 'Trang 100' }));
  expect(change).toHaveBeenCalledWith(1188);
});

it('supports arrow, Home and End navigation across recommendation tabs', async () => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  const user = userEvent.setup();
  render(<RecommendationResultsView selectedIngredients={[MOCK_MAIN_INGREDIENTS[0]]} excludedPantryIds={[]} mainIngredientIds={[]} desiredMinutes={null} onMainIngredientIdsChange={vi.fn()} onDesiredMinutesChange={vi.fn()} onBackToKitchen={vi.fn()} onSelectRecipe={vi.fn()} embeddedInStudio />);
  const all = await screen.findByTestId('studio-tab-all');
  all.focus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByTestId('studio-tab-ready')).toHaveFocus();
  expect(screen.getByTestId('studio-tab-ready')).toHaveAttribute('aria-selected', 'true');
  await user.keyboard('{End}');
  expect(screen.getByTestId('studio-tab-missing')).toHaveFocus();
  await user.keyboard('{Home}');
  expect(all).toHaveFocus();
});

it('opens CMS mobile navigation as a modal and restores its trigger after Escape', async () => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  vi.spyOn(adminApi, 'listAdminRecipes').mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });
  const user = userEvent.setup();
  render(<AdminCmsView onBackHome={vi.fn()} />);
  const trigger = await screen.findByRole('button', { name: 'Mở menu quản trị' });
  trigger.focus();
  await user.click(trigger);
  expect(screen.getByRole('dialog', { name: 'Điều hướng quản trị' })).toHaveAttribute('aria-modal', 'true');
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Điều hướng quản trị' })).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});
