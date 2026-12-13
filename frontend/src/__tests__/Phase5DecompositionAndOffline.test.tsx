import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppLayout } from '../shared/components/AppLayout';
import { HomeView } from '../features/recipes/HomeView';
import { NewtasteAuthSurface } from '../features/auth/NewtasteAuthSurface';
import { AuthProvider } from '../features/auth/AuthContext';

beforeEach(() => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: true,
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Phase 5 offline banner & local authentic imagery', () => {
  it('displays non-intrusive offline status banner immediately on disconnect and clears on reconnect', () => {
    render(
      <AuthProvider>
        <AppLayout
          activeTab="home"
          onTabChange={vi.fn()}
          selectedMainCount={0}
        >
          <div>Nội dung chính</div>
        </AppLayout>
      </AuthProvider>
    );

    expect(
      screen.queryByTestId('offline-status-banner')
    ).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    const banner = screen.getByTestId('offline-status-banner');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toHaveTextContent(/Đang mất kết nối mạng/i);

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(
      screen.queryByTestId('offline-status-banner')
    ).not.toBeInTheDocument();
  });

  it('HomeView editorial category cards and NewtasteAuthSurface use local assets with zero Unsplash URLs', async () => {
    const { container: homeContainer } = render(
      <HomeView
        onOpenRecipesPage={vi.fn()}
        onOpenKitchen={vi.fn()}
        onApplyStarterSlugs={vi.fn()}
        onSelectRecipe={vi.fn()}
      />
    );

    await screen.findByTestId('home-more-recipes-categories');
    const homeImgs = Array.from(homeContainer.querySelectorAll('img'));
    expect(homeImgs.length).toBeGreaterThanOrEqual(4);
    for (const img of homeImgs) {
      const src = img.getAttribute('src') ?? '';
      expect(src).not.toContain('images.unsplash.com');
      expect(src.startsWith('/')).toBe(true);
    }

    const { container: authContainer } = render(
      <AuthProvider>
        <NewtasteAuthSurface initialMode="signin" />
      </AuthProvider>
    );
    const authImgs = Array.from(authContainer.querySelectorAll('img'));
    expect(authImgs).toHaveLength(2);
    for (const img of authImgs) {
      const src = img.getAttribute('src') ?? '';
      expect(src).not.toContain('images.unsplash.com');
      expect(src.startsWith('/')).toBe(true);
    }
  });
});
