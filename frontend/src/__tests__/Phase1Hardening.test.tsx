import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NewtasteAuthSurface } from '../features/auth/NewtasteAuthSurface';
import { RecommendationCard } from '../features/recommend/components/RecommendationCard';
import { IngredientKitchenView } from '../features/search/IngredientKitchenView';
import { Ingredient, RecommendationItem } from '../shared/api/types';

const mockSignUp = vi.fn(async () => ({ ok: true, message: 'OK' }));

vi.mock('../features/auth/AuthContext', () => ({
  DEV_PROFILE_PRESETS: [],
  useAuth: () => ({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: false,
    authNotice: null,
    isSupabaseReady: true,
    isDevTokenAvailable: false,
    isAuthModalOpen: true,
    authModalInitialView: 'signup',
    openAuthModal: vi.fn(),
    closeAuthModal: vi.fn(),
    signInWithPassword: vi.fn(async () => ({ ok: true })),
    signUpWithPassword: mockSignUp,
    requestPasswordReset: vi.fn(async () => ({ ok: true })),
    signInWithDevPreset: vi.fn(() => ({ ok: true })),
    signInWithCustomDevUuid: vi.fn(() => ({ ok: true })),
    signOut: vi.fn(async () => {}),
  }),
}));

const SAMPLE_MAIN: Ingredient[] = [
  {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'dau-hu',
    name_vi: 'Đậu hũ',
    category: 'protein',
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'ca-chua',
    name_vi: 'Cà chua',
    category: 'vegetable',
    is_active: true,
  },
];

const SAMPLE_PANTRY: Ingredient[] = [
  {
    id: '11111111-1111-4111-8111-111111111106',
    slug: 'muoi',
    name_vi: 'Muối',
    category: 'pantry',
    is_active: true,
  },
];

const SAMPLE_RECOMMENDATION: RecommendationItem = {
  recipe: {
    id: '22222222-2222-4222-8222-222222222201',
    slug: 'dau-hu-sot-ca-chua',
    name_vi: 'Đậu hũ sốt cà chua',
    cuisine_code: 'VN',
    prep_minutes: 10,
    cook_minutes: 20,
    total_minutes: 30,
    cover_image_url: null,
  },
  availability: 'ready',
  reasoning_status: 'READY',
  score: 91,
  score_breakdown: { C: 1, G: 1, T: 0.67, P: 0.6 },
  score_contributions: { C: 50, G: 25, T: 10, P: 6 },
  matched_ingredient_ids: ['11111111-1111-4111-8111-111111111103'],
  missing_required_ingredient_ids: [],
  missing_optional_ingredient_ids: [],
  explanation_vi: 'Đủ nguyên liệu bắt buộc.',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Phase 1 Hardening (F-P1-01, F-P1-02, F-P1-06)', () => {
  it('F-P1-01: RecommendationCard does not clip its XAI score popover with overflow-hidden and elevates stacking order while open', () => {
    render(
      <RecommendationCard
        item={SAMPLE_RECOMMENDATION}
        knownIngredients={SAMPLE_MAIN}
        onSelectRecipe={vi.fn()}
      />
    );

    const card = screen.getByTestId('recommendation-card-dau-hu-sot-ca-chua');
    expect(card.className).not.toContain('overflow-hidden');

    const trigger = screen.getByTestId('recommendation-score-dau-hu-sot-ca-chua');
    const popover = screen.getByTestId('score-xai-dau-hu-sot-ca-chua');
    expect(popover).toHaveAttribute('hidden');

    fireEvent.click(trigger);
    expect(popover).not.toHaveAttribute('hidden');
    expect(card.className).toContain('z-dropdown');
    expect(popover.className).toContain('inset-x-0');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(popover).toHaveAttribute('hidden');
    expect(card.className).not.toContain('z-dropdown');
  });

  it('F-P1-02: Auth signup blocks empty or mismatched confirmPassword and associates inline ARIA errors', async () => {
    render(<NewtasteAuthSurface initialMode="signup" />);

    const emailInput = screen.getByTestId('auth-email-input');
    const passwordInput = screen.getByTestId('auth-password-input');
    const confirmInput = screen.getByTestId('auth-confirm-password-input');
    const submitBtn = screen.getByTestId('auth-submit-btn');

    fireEvent.change(emailInput, { target: { value: 'cook@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'secret123' } });

    // Empty confirmPassword must be rejected, not silently submitted
    fireEvent.click(submitBtn);
    expect(mockSignUp).not.toHaveBeenCalled();
    expect(confirmInput).toHaveAttribute('aria-invalid', 'true');
    expect(confirmInput).toHaveAttribute(
      'aria-describedby',
      'auth-confirm-password-error'
    );
    expect(document.getElementById('auth-confirm-password-error')).toHaveTextContent(
      /nhập lại mật khẩu/i
    );

    // Mismatched confirmPassword must be rejected
    fireEvent.change(confirmInput, { target: { value: 'wrong123' } });
    fireEvent.click(submitBtn);
    expect(mockSignUp).not.toHaveBeenCalled();
    expect(confirmInput).toHaveAttribute('aria-invalid', 'true');
    expect(document.getElementById('auth-confirm-password-error')).toHaveTextContent(
      /chưa trùng khớp/i
    );

    // Matching confirmPassword submits cleanly
    fireEvent.change(confirmInput, { target: { value: 'secret123' } });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith('cook@example.com', 'secret123', '');
    });
    expect(await screen.findByTestId('auth-feedback-banner')).toHaveTextContent('OK');
  });

  it('distinguishes unknown, failed and empty pantry data and allows retry', () => {
    const retry = vi.fn();
    const view = (status: 'loading' | 'ready' | 'error') => (
      <IngredientKitchenView studioMode selectedIngredients={[]} onSelectedIngredientsChange={vi.fn()}
        excludedPantryIds={[]} onExcludedPantryIdsChange={vi.fn()} sharedMainIngredients={SAMPLE_MAIN}
        sharedPantryIngredients={[]} sharedPantryStatus={status} onRetrySharedCatalog={retry} />
    );
    const { rerender } = render(view('loading'));
    fireEvent.click(screen.getByTestId('floating-basket-open-btn'));
    expect(screen.getByTestId('basket-open-options')).toHaveTextContent('Đang tải gia vị');
    fireEvent.click(screen.getByTestId('basket-open-options'));
    rerender(view('error'));
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(retry).toHaveBeenCalledOnce();
    rerender(view('ready'));
    expect(screen.getByText('Chưa có gia vị trong danh mục.')).toBeInTheDocument();
  });

  it('F-P1-06: IngredientKitchenView skips duplicate catalog fetch when shared catalogs are provided by App', () => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'false');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(
      <IngredientKitchenView
        studioMode
        selectedIngredients={[]}
        onSelectedIngredientsChange={vi.fn()}
        excludedPantryIds={[]}
        onExcludedPantryIdsChange={vi.fn()}
        sharedMainIngredients={SAMPLE_MAIN}
        sharedPantryIngredients={SAMPLE_PANTRY}
        sharedPantryStatus="ready"
        sharedCatalogError={false}
      />
    );

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('ingredient-card-dau-hu')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('floating-basket-open-btn'));
    expect(screen.getByText(/Gia vị có sẵn \(1\/1\)/i)).toBeInTheDocument();
  });
});
