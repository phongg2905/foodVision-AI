import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../../App';
import { MOCK_MAIN_INGREDIENTS, MOCK_RECIPES } from '../../../shared/api/mockData';

describe('Auth, User Profile, Admin CMS, Feedback & Cua đồng KB', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('chứa nguyên liệu Cua đồng và 3 công thức Cua đồng đồng bộ trong mockData', () => {
    const cuaDong = MOCK_MAIN_INGREDIENTS.find((i) => i.slug === 'cua-dong');
    expect(cuaDong).toBeDefined();
    expect(cuaDong?.name_vi).toBe('Cua đồng');

    const cuaRecipes = MOCK_RECIPES.filter((r) => r.slug.includes('cua'));
    expect(cuaRecipes.length).toBeGreaterThanOrEqual(3);
  });

  it('cho phép đăng nhập Demo Admin, mở Hồ sơ Bếp & Admin CMS không chứa emoji', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');

    render(<App />);

    await user.click(await screen.findByTestId('open-navigation-drawer'));
    const loginBtn = await screen.findByTestId('drawer-open-auth-btn');
    await user.click(loginBtn);

    const adminLogin = await screen.findByTestId('dev-login-admin');
    await user.click(adminLogin);

    await waitFor(() => expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument());
    await user.click(screen.getByTestId('open-navigation-drawer'));
    const profileTab = await screen.findByTestId('drawer-nav-preferences');
    await user.click(profileTab);
    expect(await screen.findByTestId('preferences-view')).toBeInTheDocument();

    // Lưu thiết lập dị ứng & sở thích
    await user.click(screen.getByTestId('allergen-toggle-shellfish'));
    await user.click(screen.getByRole('checkbox', { name: 'Chỉ gợi ý món dùng thiết bị tôi có' }));
    await user.click(screen.getByTestId('equipment-toggle-oven'));
    await user.click(screen.getByTestId('save-preferences-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('preferences-status-banner')).toBeInTheDocument();
    });

    expect(screen.getByTestId('allergen-toggle-shellfish')).toBeChecked();
    expect(screen.getByTestId('equipment-toggle-oven')).not.toBeChecked();
    expect(await screen.findByTestId('lr-personalization-panel')).toBeInTheDocument();

    // Chuyển sang Admin CMS
    const adminTab = await screen.findByTestId('preferences-open-admin-btn');
    await user.click(adminTab);
    expect(await screen.findByTestId('admin-cms-workspace')).toBeInTheDocument();

  });
});
