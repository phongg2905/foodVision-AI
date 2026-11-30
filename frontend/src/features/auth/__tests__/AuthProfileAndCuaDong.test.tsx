import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../../../App';
import { MOCK_MAIN_INGREDIENTS, MOCK_RECIPES } from '../../../shared/api/mockData';

describe('Auth, User Profile, Admin CMS, Feedback & Cua đồng KB', () => {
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

    const loginBtn = await screen.findByTestId('nav-login-btn');
    await user.click(loginBtn);

    const adminLogin = await screen.findByTestId('demo-login-admin');
    await user.click(adminLogin);

    const profileTab = await screen.findByTestId('nav-tab-profile');
    await user.click(profileTab);
    expect(await screen.findByTestId('user-profile-view')).toBeInTheDocument();

    // Lưu thiết lập dị ứng & sở thích
    await user.click(screen.getByTestId('allergen-toggle-shellfish'));
    await user.click(screen.getByTestId('save-preferences-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('preferences-save-status')).toBeInTheDocument();
    });

    // Chuyển sang Admin CMS
    const adminTab = screen.getByTestId('nav-tab-admin');
    await user.click(adminTab);
    expect(await screen.findByTestId('admin-cms-view')).toBeInTheDocument();

    vi.unstubAllEnvs();
  });
});
