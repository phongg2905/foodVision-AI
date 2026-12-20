import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { HeroImageShowcase } from '../features/recipes/components/HeroImageShowcase';
import { RecipeCatalogView } from '../features/recipes/RecipeCatalogView';
import { CookingModeModal } from '../features/recipes/components/CookingModeModal';
import { NewtasteAuthSurface } from '../features/auth/NewtasteAuthSurface';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { PreferencesView } from '../features/user/PreferencesView';
import { FavoritesView } from '../features/user/FavoritesView';
import { AdminRecipesSection } from '../features/admin/AdminRecipesSection';
import { AdminAIModelsSection } from '../features/admin/AdminAIModelsSection';
import * as recipesApi from '../shared/api/recipesApi';
import * as userFeaturesApi from '../shared/api/userFeaturesApi';
import * as preferencesApi from '../shared/api/preferencesApi';
import * as ingredientsApi from '../shared/api/ingredientsApi';
import * as adminApi from '../shared/api/adminApi';
import * as authClient from '../shared/api/client';
import {
  MOCK_MAIN_INGREDIENTS,
  MOCK_PANTRY_INGREDIENTS,
  MOCK_RECIPES,
} from '../shared/api/mockData';

const DevAutoLogin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, signInWithDevPreset } = useAuth();
  return (
    <>
      {!isAuthenticated && (
        <button
          type="button"
          data-testid="test-trigger-dev-login"
          onClick={() => signInWithDevPreset('user-a')}
        >
          Login A
        </button>
      )}
      {children}
    </>
  );
};

beforeEach(() => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  window.localStorage?.clear?.();
  window.sessionStorage?.clear?.();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  authClient.registerAccessTokenGetter(() => null);
  adminApi.resetMockAdminStore();
});

describe('UX optimization pass regressions', () => {
  it('allows pausing hero slide auto-rotation (WCAG 2.2.2) and switching slides directly', () => {
    render(<HeroImageShowcase />);
    const toggleBtn = screen.getByTestId('hero-rotation-toggle-btn');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(toggleBtn).toHaveTextContent(/Tiếp tục/i);

    const firstSlideBtn = screen.getByRole('button', {
      name: /Xem ảnh Canh cà chua trứng/i,
    });
    fireEvent.click(firstSlideBtn);
    expect(firstSlideBtn).toHaveAttribute('aria-current', 'true');
  });

  it('renders Catalog in unified 4:3 editorial card grid without redundant view-mode switcher', async () => {
    vi.spyOn(recipesApi, 'listRecipes').mockResolvedValue({
      items: MOCK_RECIPES.slice(0, 2),
      total: 2,
      limit: 12,
      offset: 0,
    });

    render(<RecipeCatalogView onSelectRecipe={vi.fn()} />);

    expect(
      await screen.findByTestId(`recipe-card-${MOCK_RECIPES[0].slug}`)
    ).toBeInTheDocument();
    expect(screen.queryByTestId('catalog-view-compact')).not.toBeInTheDocument();
  });

  it('runs step countdown timer, arrow-key navigation and completion view in Cooking Mode', () => {
    vi.useFakeTimers();
    const onSelectStep = vi.fn();
    const onToggleStepCompleted = vi.fn();
    const steps = [
      { step_no: 1, instruction: 'Đun nước sôi', estimated_minutes: 1 },
      { step_no: 2, instruction: 'Cho nguyên liệu vào', estimated_minutes: 2 },
    ];

    const { rerender } = render(
      <CookingModeModal
        open
        recipeName="Canh chua"
        sortedSteps={steps}
        sortedIngredients={[]}
        activeStepIdx={0}
        completedSteps={[]}
        showIngredients={false}
        baseServings={2}
        currentServings={2}
        onSelectStep={onSelectStep}
        onToggleStepCompleted={onToggleStepCompleted}
        onToggleShowIngredients={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const timerBtn = screen.getByTestId('cooking-timer-toggle');
    expect(timerBtn).toHaveTextContent(/Hẹn giờ 1 phút/i);
    fireEvent.click(timerBtn);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(timerBtn).toHaveTextContent('00:57');

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onSelectStep).toHaveBeenCalledWith(1);

    rerender(
      <CookingModeModal
        open
        recipeName="Canh chua"
        sortedSteps={steps}
        sortedIngredients={[]}
        activeStepIdx={1}
        completedSteps={[1]}
        showIngredients={false}
        baseServings={2}
        currentServings={2}
        onSelectStep={onSelectStep}
        onToggleStepCompleted={onToggleStepCompleted}
        onToggleShowIngredients={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('cooking-finish-btn'));
    expect(screen.getByTestId('cooking-completion-screen')).toBeInTheDocument();
  });

  it('validates email format and toggles password visibility in Auth surface', async () => {
    render(
      <AuthProvider>
        <NewtasteAuthSurface />
      </AuthProvider>
    );

    const emailInput = screen.getByTestId('auth-email-input');
    const passwordInput = screen.getByTestId('auth-password-input');
    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByTestId('auth-toggle-password-visibility'));
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.submit(screen.getByTestId('auth-submit-btn').closest('form')!);

    expect(
      await screen.findByText(/Địa chỉ email chưa đúng định dạng/i)
    ).toBeInTheDocument();
  });

  it('shows explicit safety notice when allergen query has no catalog match in Preferences', async () => {
    vi.spyOn(preferencesApi, 'getMyPreferences').mockResolvedValue({
      user_id: '00000000-0000-4000-8000-0000000000a1',
      allergic_ingredient_ids: [],
      kitchen_spice_ids: [],
      favorite_ingredient_ids: [],
      updated_at: null,
    });
    vi.spyOn(ingredientsApi, 'searchMainIngredients').mockResolvedValue({
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
    });

    render(
      <AuthProvider>
        <DevAutoLogin>
          <PreferencesView
            catalogMainIngredients={MOCK_MAIN_INGREDIENTS}
            pantryIngredients={MOCK_PANTRY_INGREDIENTS}
          />
        </DevAutoLogin>
      </AuthProvider>
    );

    fireEvent.click(screen.getByTestId('test-trigger-dev-login'));
    const allergyInput = await screen.findByTestId('allergic-search-input');
    expect(allergyInput).toHaveAttribute('role', 'combobox');

    fireEvent.focus(allergyInput);
    fireEvent.change(allergyInput, { target: { value: 'hạt mắc ca lạ' } });

    expect(
      await screen.findByTestId('allergic-search-empty')
    ).toBeInTheDocument();
  });

  it('offers an Undo toast after removing a favorite recipe', async () => {
    const sample = {
      recipe_id: MOCK_RECIPES[0].id,
      created_at: '2026-12-04T12:00:00Z',
      recipe: MOCK_RECIPES[0],
    };
    const onRestoreFavorite = vi.fn().mockResolvedValue(true);
    const onRemoveFavorite = vi.fn().mockResolvedValue(true);
    vi.spyOn(userFeaturesApi, 'listFavorites').mockResolvedValue({
      items: [sample],
      total: 1,
      limit: 50,
      offset: 0,
    });

    render(
      <AuthProvider>
        <DevAutoLogin>
          <FavoritesView
            onSelectRecipe={vi.fn()}
            onExploreCatalog={vi.fn()}
            onRemoveFavorite={onRemoveFavorite}
            onRestoreFavorite={onRestoreFavorite}
          />
        </DevAutoLogin>
      </AuthProvider>
    );

    fireEvent.click(screen.getByTestId('test-trigger-dev-login'));
    fireEvent.click(
      await screen.findByTestId(`remove-favorite-btn-${MOCK_RECIPES[0].slug}`)
    );

    const undoBtn = await screen.findByRole('button', { name: 'Hoàn tác' });
    fireEvent.click(undoBtn);

    await waitFor(() => {
      expect(onRestoreFavorite).toHaveBeenCalledWith(MOCK_RECIPES[0].id);
    });
  });

  it('requires confirmation before archiving a published CMS recipe and exposes cover image input', async () => {
    authClient.registerAccessTokenGetter(
      () => 'user:00000000-0000-4000-8000-000000000001'
    );
    const statusSpy = vi.spyOn(adminApi, 'setAdminRecipeStatus');

    render(<AdminRecipesSection />);

    const firstArchiveBtn = await screen.findByTestId(
      `admin-archive-recipe-${MOCK_RECIPES[0].slug}`
    );
    fireEvent.click(firstArchiveBtn);

    expect(
      await screen.findByTestId('admin-archive-recipe-dialog')
    ).toBeInTheDocument();
    expect(statusSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('admin-confirm-archive-recipe-btn'));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(
        MOCK_RECIPES[0].id,
        'archived',
        expect.anything()
      );
    });

    fireEvent.click(screen.getByTestId('admin-new-recipe-btn'));
    expect(
      await screen.findByTestId('admin-recipe-cover-input')
    ).toBeInTheDocument();
  });

  it('requires confirmation before activating or rolling back a live AI model', async () => {
    authClient.registerAccessTokenGetter(
      () => 'user:00000000-0000-4000-8000-000000000001'
    );
    vi.spyOn(adminApi, 'listAdminAIModels').mockResolvedValue({
      items: [
        {
          id: 'mod-active',
          version: 'yolo11n-v1',
          family: 'yolo11n',
          dataset_version: 'vn-20c-v1',
          status: 'active',
          confidence_threshold: 0.25,
        },
        {
          id: 'mod-archived',
          version: 'yolo11n-v0',
          family: 'yolo11n',
          dataset_version: 'vn-20c-v0',
          status: 'archived',
          confidence_threshold: 0.25,
        },
      ],
      total: 2,
      limit: 30,
      offset: 0,
    });
    vi.spyOn(adminApi, 'listAdminAILabels').mockResolvedValue({
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
    });
    const activateSpy = vi
      .spyOn(adminApi, 'setAdminAIModelStatus')
      .mockResolvedValue({
        id: 'mod-archived',
        version: 'yolo11n-v0',
        family: 'yolo11n',
        dataset_version: 'vn-20c-v0',
        status: 'active',
        confidence_threshold: 0.25,
      });

    render(<AdminAIModelsSection />);

    fireEvent.click(
      await screen.findByTestId('admin-activate-model-yolo11n-v0')
    );

    expect(
      await screen.findByTestId('admin-activate-model-dialog')
    ).toBeInTheDocument();
    expect(activateSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('admin-confirm-activate-model-btn'));
    await waitFor(() => {
      expect(activateSpy).toHaveBeenCalledWith(
        'mod-archived',
        'active',
        expect.anything()
      );
    });
  });

  it('keeps the Ingredient Gallery mounted smoothly while selecting items and switches cleanly to Results on submit', async () => {
    window.history.replaceState({}, '', '/?tab=kitchen');
    render(<App />);

    const workspace = await screen.findByTestId('kitchen-studio-workspace');
    expect(workspace).toHaveAttribute('data-layout-stage', 'kitchen-basket');
    const searchInputBefore = screen.getByLabelText('Tìm nguyên liệu đang có');
    expect(screen.getByTestId('floating-basket-scan-cta')).toBeInTheDocument();

    // Chọn 1 nguyên liệu: ô tìm kiếm giữ nguyên instance DOM, thẻ đổi trạng thái aria-pressed, chưa tự gọi tìm món
    fireEvent.click(await screen.findByTestId('ingredient-card-dau-hu'));
    expect(screen.getByTestId('ingredient-card-dau-hu')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByLabelText('Tìm nguyên liệu đang có')).toBe(
      searchInputBefore
    );
    expect(screen.queryByTestId('recommend-studio-grid')).not.toBeInTheDocument();
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent(
      'Xem món phù hợp'
    );

    // Thời gian nấu tinh gọn 1 hàng preset (không còn ô nhập tay hay toggle 2 chế độ dư thừa)
    fireEvent.click(screen.getByTestId('kitchen-options-btn'));
    fireEvent.click(screen.getByTestId('desired-time-preset-30'));
    expect(screen.getByTestId('desired-time-preset-30')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(
      screen.queryByRole('group', { name: 'Cách áp dụng thời gian' })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('cook-options-done-btn'));

    // Gõ tên gia vị cơ bản trong ô tìm kiếm hiện gợi ý mở mục Gia vị thay vì "Không tìm thấy"
    fireEvent.change(searchInputBefore, { target: { value: 'nước mắm' } });
    expect(
      await screen.findByTestId('ingredient-search-pantry-hint')
    ).toHaveTextContent(/Nước mắm.*Gia vị cơ bản/i);
    fireEvent.click(screen.getByRole('button', { name: 'Mở mục Gia vị cơ bản' }));
    expect(screen.getByTestId('cook-options-sheet')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('cook-options-done-btn'));

    // Bấm Tìm món chuyển sang pha kết quả toàn chiều rộng
    fireEvent.click(screen.getByTestId('kitchen-find-recipes'));
    expect(await screen.findByTestId('recommend-studio-grid')).toBeInTheDocument();
    expect(screen.getByTestId('kitchen-studio-workspace')).toHaveAttribute(
      'data-layout-stage',
      'kitchen-results'
    );

    // Mở bảng giỏ, xóa toàn bộ nguyên liệu rồi bấm Hoàn tác
    fireEvent.click(screen.getByTestId('floating-basket-open-btn'));
    fireEvent.click(await screen.findByTestId('basket-sheet-clear-all'));
    fireEvent.click(await screen.findByTestId('confirm-clear-basket-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('kitchen-studio-workspace')).toHaveAttribute(
        'data-layout-stage',
        'kitchen-basket'
      );
    });
    fireEvent.click(await screen.findByTestId('island-undo-btn'));
    expect(screen.getByTestId('kitchen-find-recipes')).toBeEnabled();
    fireEvent.click(screen.getByTestId('floating-basket-open-btn'));
    expect(await screen.findByTestId('selected-chip-dau-hu')).toBeInTheDocument();
    expect(screen.getByTestId('basket-sheet-find-recipes')).toBeEnabled();
    expect(screen.queryByTestId('recommend-studio-grid')).not.toBeInTheDocument();
  });
});
