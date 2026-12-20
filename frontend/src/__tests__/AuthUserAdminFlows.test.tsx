import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { getRegisteredAccessToken } from '../shared/api/client';
import * as userFeatures from '../shared/api/userFeaturesApi';
import { MOCK_RECIPES } from '../shared/api/mockData';
import { resetMockPreferencesStore } from '../shared/api/preferencesApi';
import { resetMockAdminStore } from '../shared/api/adminApi';

describe('Thẻ #31 — 3 Trang Cá nhân Độc lập (/favorites, /history, /preferences bỏ 3 hộp thống kê), Popup AuthModal 2 cột đồng nhất, Trang chủ NEWTASTE 5 phân đoạn & /admin độc lập', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');
    window.sessionStorage?.clear?.();
    if (typeof window.localStorage?.clear === 'function') {
      window.localStorage.clear();
    }
    window.history.replaceState({}, '', '/');
    userFeatures.resetMockUserFeaturesStore();
    resetMockPreferencesStore();
    resetMockAdminStore();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('Trang chủ NEWTASTE tinh gọn (Hero + Khám phá công thức + 4 đĩa Nhóm món) và chuyển sang Trang Công thức riêng có lọc sẵn', async () => {
    render(<App />);

    expect(await screen.findByTestId('home-view')).toBeInTheDocument();
    expect(
      await screen.findByTestId('open-recipe-dau-hu-sot-ca-chua')
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('home-more-recipes-categories')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('home-chef-feature-section')).not.toBeInTheDocument();
    expect(screen.queryByTestId('recipes-page-view')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('home-category-plate-quick-easy'));
    expect(await screen.findByTestId('recipes-page-view')).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=recipes&max=15');
    expect(
      screen.getByRole('heading', { name: 'Kho Công Thức' })
    ).toBeInTheDocument();
  });

  it('F6.1: Menu nhahang tách rõ 3 mục cá nhân 1-chạm; khi chưa đăng nhập bấm bất kỳ mục cá nhân nào hay bấm "Đăng nhập / Đăng ký" đều mở chung 1 Popup AuthModal 2 cột', async () => {
    render(<App />);

    expect(getRegisteredAccessToken()).toBeNull();
    expect(await screen.findByTestId('home-view')).toBeInTheDocument();

    const primaryNavigation = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    expect(within(primaryNavigation).getByRole('link', { name: 'Hôm nay nấu gì?' })).toHaveAttribute('href', '/?tab=kitchen');
    expect(within(primaryNavigation).getByRole('link', { name: 'Công thức' })).toHaveAttribute('href', '/?tab=recipes');
    expect(within(primaryNavigation).queryByRole('link', { name: 'Yêu thích' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    expect(screen.getByTestId('drawer-nav-favorites')).toBeInTheDocument();
    expect(screen.getByTestId('drawer-primary-navigation')).toHaveClass('lg:hidden');
    expect(screen.getByRole('navigation', { name: 'Không gian cá nhân' })).toHaveClass('lg:hidden');
    expect(screen.getByTestId('drawer-nav-history')).toBeInTheDocument();
    expect(screen.getByTestId('drawer-nav-preferences')).toBeInTheDocument();
    expect(screen.queryByTestId('drawer-nav-admin')).not.toBeInTheDocument();

    // Chưa đăng nhập bấm "Hồ sơ & Vị giác" -> mở Popup AuthModal ngay trên Trang chủ
    fireEvent.click(screen.getByTestId('drawer-nav-preferences'));
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();
    expect(screen.getByTestId('home-view')).toBeInTheDocument();

    // Đóng Popup -> vẫn đứng yên ở Trang chủ
    fireEvent.click(screen.getByTestId('close-auth-modal'));
    expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe('hidden');

    // Bấm nút "Đăng nhập / Đăng ký" -> mở ĐÚNG CÙNG Popup AuthModal đó (TC-40)
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-open-auth-btn'));
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('auth-tab-forgot'));
    expect(
      screen.getByRole('heading', { name: 'Đặt lại mật khẩu' })
    ).toBeInTheDocument();

    // Đóng Popup rồi bấm lại "Hồ sơ & Vị giác" -> đăng nhập xong mở thẳng vào trang Hồ sơ & Vị giác (?tab=preferences)!
    fireEvent.click(screen.getByTestId('close-auth-modal'));
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-preferences'));
    fireEvent.click(screen.getByTestId('dev-login-user-a'));

    await waitFor(() => {
      expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument();
    });
    expect(await screen.findByTestId('preferences-view')).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=preferences');
    expect(getRegisteredAccessToken()).toBe(
      'user:00000000-0000-4000-8000-0000000000a1'
    );

    // Đăng xuất ngay từ Thẻ Hồ sơ cá nhân -> quay về Trang chủ sạch sẽ (TC-46)
    fireEvent.click(screen.getByTestId('preferences-signout-btn'));
    await waitFor(() => {
      expect(getRegisteredAccessToken()).toBeNull();
    });
    expect(await screen.findByTestId('home-view')).toBeInTheDocument();
  });

  it('shows and removes a favorite that is saved beyond the first API page', async () => {
    const recipe = MOCK_RECIPES.find((item) => item.slug === 'dau-hu-sot-ca-chua')!;
    const favorite = { recipe_id: recipe.id, recipe, created_at: '2026-12-04T12:00:00Z' };
    const firstPage = Array.from({ length: 50 }, (_, index) => ({
      ...favorite, recipe_id: 'other-recipe-' + index,
    }));
    const list = vi.spyOn(userFeatures, 'listFavorites')
      .mockResolvedValueOnce({ items: firstPage, total: 51, limit: 50, offset: 0 })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ items: firstPage, total: 51, limit: 50, offset: 0 })
      .mockResolvedValueOnce({ items: [favorite], total: 51, limit: 50, offset: 50 });
    const remove = vi.spyOn(userFeatures, 'removeFavorite').mockResolvedValue();
    const add = vi.spyOn(userFeatures, 'addFavorite');
    render(<App />);
    fireEvent.click(await screen.findByTestId('open-recipe-dau-hu-sot-ca-chua'));
    const toggle = await screen.findByTestId('recipe-favorite-toggle-btn');
    fireEvent.click(toggle);
    fireEvent.click(screen.getByTestId('dev-login-user-a'));

    expect(await screen.findByText('Chưa thể tải trạng thái món yêu thích.')).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'));
    expect(list).toHaveBeenCalledWith(50, 50, expect.any(AbortSignal));
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'false'));
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(recipe.id, expect.any(AbortSignal));
    expect(add).not.toHaveBeenCalled();
  });

  it('F6.2: Trang Món ăn yêu thích độc lập (?tab=favorites) — lưu idempotent (TC-17), bỏ lưu (TC-18), đánh giá sao upsert (TC-19, TC-45) và cô lập dữ liệu User A vs User B (SEC-01, DEF-08)', async () => {
    render(<App />);

    const openDetailBtn = await screen.findByTestId(
      'open-recipe-dau-hu-sot-ca-chua'
    );
    fireEvent.click(openDetailBtn);

    const favToggleBtn = await screen.findByTestId(
      'recipe-favorite-toggle-btn'
    );

    fireEvent.click(favToggleBtn);
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('dev-login-user-a'));

    await waitFor(() => {
      expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('recipe-favorite-toggle-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('recipe-favorite-toggle-btn')).toHaveAttribute(
        'aria-pressed',
        'true'
      );
    });

    expect(screen.getByTestId('feedback-submit-btn')).toBeDisabled();
    fireEvent.click(screen.getByTestId('feedback-star-4'));
    fireEvent.change(screen.getByTestId('feedback-note-input'), {
      target: { value: 'Nấu nhanh, vừa miệng.' },
    });
    fireEvent.click(screen.getByTestId('feedback-submit-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('feedback-status-message')).toHaveTextContent(
        '4/5 sao'
      );
    });

    fireEvent.click(screen.getByTestId('feedback-star-5'));
    fireEvent.click(screen.getByTestId('feedback-submit-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('feedback-status-message')).toHaveTextContent(
        '5/5 sao'
      );
    });

    // Mở thẳng Trang Món ăn yêu thích 1-chạm (?tab=favorites)
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-favorites'));
    expect(await screen.findByTestId('favorites-view')).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=favorites');
    expect(
      await screen.findByTestId('favorite-card-dau-hu-sot-ca-chua')
    ).toBeInTheDocument();

    const savedSearch = screen.getByRole('searchbox', { name: 'Tìm trong món đã lưu' });
    fireEvent.change(savedSearch, { target: { value: 'dau hu' } });
    expect(screen.getByTestId('favorite-card-dau-hu-sot-ca-chua')).toBeInTheDocument();
    fireEvent.change(savedSearch, { target: { value: 'khong-co-mon-nay' } });
    expect(screen.getByRole('heading', { name: 'Chưa tìm thấy món đã lưu' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Xóa tìm kiếm' }));
    expect(screen.getByTestId('favorite-card-dau-hu-sot-ca-chua')).toBeInTheDocument();

    // Đăng xuất rồi bấm Món ăn yêu thích -> mở Popup AuthModal -> đăng nhập User B -> tự vào Trang Yêu thích của User B (trống, cô lập dữ liệu SEC-01)
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-signout-btn'));
    expect(await screen.findByTestId('home-view')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-favorites'));
    const modalForB = await screen.findByTestId('auth-modal');
    fireEvent.click(within(modalForB).getByTestId('dev-login-user-b'));
    expect(
      await screen.findByTestId('favorites-empty-state')
    ).toBeInTheDocument();

    // Quay lại User A và bỏ lưu (TC-18)
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-signout-btn'));
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-favorites'));
    const modalForA = await screen.findByTestId('auth-modal');
    fireEvent.click(within(modalForA).getByTestId('dev-login-user-a'));

    const removeBtn = await screen.findByTestId(
      'remove-favorite-btn-dau-hu-sot-ca-chua'
    );
    fireEvent.click(removeBtn);
    expect(
      await screen.findByTestId('favorites-empty-state')
    ).toBeInTheDocument();
  });

  it('F6.3 & F6.4: Trang Lịch sử quét độc lập (?tab=history, Split View + xóa cascade TC-47) và Trang Hồ sơ & Vị giác độc lập (?tab=preferences, bỏ hộp thống kê — ADR-013)', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-open-auth-btn'));
    fireEvent.click(screen.getByTestId('dev-login-user-a'));

    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-kitchen'));
    fireEvent.click(await screen.findByTestId('kitchen-camera-mode-tab'));

    const saveToggle = await screen.findByTestId('vision-save-history-toggle');
    fireEvent.click(saveToggle);
    fireEvent.change(screen.getByTestId('vision-file-input'), {
      target: { files: [await readScanFile('basket-hitl')] },
    });
    fireEvent.click(await screen.findByTestId('hitl-apply-btn'));

    // Mở thẳng Trang Lịch sử quét 1-chạm (?tab=history)
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-history'));
    expect(await screen.findByTestId('scan-history-view')).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=history');
    expect(
      await screen.findByTestId('scan-session-detail-panel')
    ).toBeInTheDocument();

    const historyView = screen.getByTestId('scan-history-view');
    fireEvent.click(
      within(historyView).getByRole('button', { name: /Xóa phiên quét/i })
    );
    const cascadeDialog = await screen.findByTestId(
      'cascade-delete-scan-dialog'
    );
    expect(
      within(cascadeDialog).getByTestId('cascade-delete-warning-copy')
    ).toHaveTextContent(/đánh giá công thức.*xóa vĩnh viễn/i);
    fireEvent.click(screen.getByTestId('confirm-delete-scan-btn'));
    expect(
      await screen.findByTestId('scan-history-empty')
    ).toBeInTheDocument();

    // Mở thẳng Trang Hồ sơ & Vị giác 1-chạm (?tab=preferences)
    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    fireEvent.click(screen.getByTestId('drawer-nav-preferences'));
    expect(await screen.findByTestId('preferences-view')).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=preferences');
    expect(screen.getByTestId('preferences-user-name')).toHaveTextContent(
      'Minh Anh'
    );

    const allergyInput = await screen.findByTestId('allergic-search-input');
    expect(screen.getByTestId('save-preferences-btn')).toBeDisabled();
    fireEvent.change(allergyInput, { target: { value: 'cà chua' } });
    fireEvent.click(
      await screen.findByTestId('add-allergic-option-ca-chua')
    );
    expect(screen.getByTestId('save-preferences-btn')).toBeEnabled();
    const leavePrompt = vi.spyOn(window, 'confirm');
    fireEvent.click(screen.getByTestId('brand-home-btn'));
    expect(
      await screen.findByTestId('unsaved-changes-dialog')
    ).toBeInTheDocument();
    expect(leavePrompt).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('unsaved-changes-cancel-btn'));
    await waitFor(() => {
      expect(
        screen.queryByTestId('unsaved-changes-dialog')
      ).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('preferences-view')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('save-preferences-btn'));
    expect(
      await screen.findByTestId('preferences-status-banner')
    ).toHaveTextContent(/thành công/i);
  });

  it('F6.5 & SEC-03: Hệ thống /admin tách hoàn toàn khỏi AppLayout người dùng, chặn 403 giả mạo localStorage, bật Popup AuthModal khi đổi tài khoản và mở đủ 5 phân hệ', async () => {
    if (typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem('role', 'admin');
      window.localStorage.setItem('isAdmin', 'true');
    }
    window.sessionStorage?.setItem?.('role', 'admin');
    window.history.replaceState({}, '', '/admin');

    render(<App />);

    expect(
      screen.queryByTestId('open-navigation-drawer')
    ).not.toBeInTheDocument();

    expect(await screen.findByTestId('admin-login-gate')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-open-auth-btn'));
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('dev-login-user-a'));
    expect(
      await screen.findByTestId('admin-forbidden-screen')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-switch-account-btn'));
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('dev-login-admin'));
    expect(
      await screen.findByTestId('admin-cms-workspace')
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('open-navigation-drawer')
    ).not.toBeInTheDocument();

    expect(
      screen.queryByTestId('admin-recipe-editor-drawer')
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-new-recipe-btn'));
    expect(
      await screen.findByTestId('admin-recipe-editor-drawer')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('admin-recipe-name-input'), {
      target: { value: 'Món thử nghiệm biên tập' },
    });
    fireEvent.change(screen.getByTestId('admin-step-minutes-0'), {
      target: { value: '45' },
    });
    expect(
      screen.getByTestId('admin-br05-step-warning')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-remove-step-0'));
    fireEvent.click(screen.getByTestId('admin-save-recipe-btn'));

    expect(
      await screen.findByTestId('admin-recipe-row-mon-thu-nghiem-bien-tap')
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByTestId('admin-publish-recipe-mon-thu-nghiem-bien-tap')
    );
    const errorBanner = await screen.findByTestId('admin-recipes-banner');
    expect(errorBanner).toHaveAttribute(
      'data-error-code',
      'RECIPE_NOT_PUBLISHABLE'
    );

    fireEvent.click(screen.getByTestId('admin-tab-ingredients'));
    expect(
      await screen.findByTestId('admin-ingredients-section')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-tab-nutrition-tags'));
    expect(
      await screen.findByTestId('admin-nutrition-tags-section')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-tab-ai-models'));
    expect(
      await screen.findByTestId('admin-ai-models-section')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-tab-audit-logs'));
    expect(await screen.findByTestId('admin-audit-table')).toHaveTextContent(
      'CREATE_RECIPE'
    );
  });
});
import { readScanFile } from '../test/scanFiles';
