import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { AppLink } from '../shared/ui';
import {
  buildCatalogUrl,
  buildRecipeDetailUrl,
  buildSpaceUrl,
  parseCatalogFiltersFromSearch,
} from '../shared/utils/appRoutes';

beforeEach(() => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Phase 4 semantic AppLink navigation & URL-synced catalog filters', () => {
  it('AppLink intercepts plain left-clicks while preserving modifier and middle clicks for new tabs', () => {
    const onNavigate = vi.fn();
    render(
      <AppLink href="/?tab=recipes" onNavigate={onNavigate}>
        Kho công thức
      </AppLink>
    );

    const link = screen.getByRole('link', { name: 'Kho công thức' });
    expect(link).toHaveAttribute('href', '/?tab=recipes');

    // Ctrl+click, Meta+click, Shift+click, middle-click không bị chặn mặc định
    const ctrlEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
    });
    link.dispatchEvent(ctrlEvent);
    expect(ctrlEvent.defaultPrevented).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();

    const metaEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      metaKey: true,
    });
    link.dispatchEvent(metaEvent);
    expect(metaEvent.defaultPrevented).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();

    const middleEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 1,
    });
    link.dispatchEvent(middleEvent);
    expect(middleEvent.defaultPrevented).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();

    // Click chuột trái thông thường -> chặn reload và gọi onNavigate
    const plainEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    link.dispatchEvent(plainEvent);
    expect(plainEvent.defaultPrevented).toBe(true);
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it('appRoutes builders & parser sanitize valid/invalid catalog query params', () => {
    expect(buildSpaceUrl('home')).toBe('/');
    expect(buildSpaceUrl('admin')).toBe('/admin');
    expect(buildSpaceUrl('kitchen')).toBe('/?tab=kitchen');
    expect(buildRecipeDetailUrl('abc-123', 'favorites')).toBe(
      '/?tab=favorites&recipe=abc-123'
    );
    expect(
      buildCatalogUrl({ query: '  canh  ', cuisine: 'VN', maxMinutes: 15, page: 2 })
    ).toBe('/?tab=recipes&q=canh&cuisine=VN&max=15&page=2');
    expect(buildCatalogUrl({ page: 1 })).toBe('/?tab=recipes');

    expect(
      parseCatalogFiltersFromSearch('?tab=recipes&q=bun&cuisine=EU&max=30&page=3')
    ).toEqual({
      query: 'bun',
      cuisine: 'EU',
      maxMinutes: 30,
      page: 3,
    });
    expect(
      parseCatalogFiltersFromSearch('?tab=recipes&cuisine=INVALID&max=999&page=-2')
    ).toEqual({
      query: '',
      cuisine: null,
      maxMinutes: null,
      page: 1,
    });
  });

  it('hydrates catalog filters from URL on initial load, syncs updates via replaceState, and preserves filters across detail back & popstate', async () => {
    window.history.replaceState({}, '', '/?tab=recipes&cuisine=EU&max=15');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByTestId('recipes-page-view')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Món Âu' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: '≤ 15 phút' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await waitFor(() => {
      expect(
        screen.getByText('Bông cải xanh và nấm áp chảo bơ tỏi')
      ).toBeInTheDocument();
      expect(
        screen.queryByText('Canh cà chua trứng')
      ).not.toBeInTheDocument();
    });

    // Thẻ công thức là liên kết ngữ nghĩa <a href> mở đúng URL chi tiết
    const cardLink = screen.getByTestId(
      'open-recipe-bong-cai-xanh-nam-ap-chao-bo-toi'
    );
    expect(cardLink.tagName).toBe('A');
    expect(cardLink.getAttribute('href')).toContain('tab=recipes');
    expect(cardLink.getAttribute('href')).toContain('recipe=');

    // Vào trang chi tiết rồi quay lại -> giữ nguyên bộ lọc URL ?tab=recipes&cuisine=EU&max=15
    await user.click(cardLink);
    expect(
      await screen.findByTestId('recipe-detail-view-bong-cai-xanh-nam-ap-chao-bo-toi')
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('recipe-detail-back-btn'));
    expect(await screen.findByTestId('recipes-page-view')).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=recipes&cuisine=EU&max=15');

    // Thay đổi bộ lọc trên giao diện -> URL tự động đồng bộ qua replaceState
    await user.click(screen.getByRole('button', { name: 'Món Việt' }));
    await user.click(screen.getByRole('button', { name: 'Mọi mốc' }));
    await waitFor(() => {
      expect(window.location.search).toBe('?tab=recipes&cuisine=VN');
    });

    // Trình duyệt điều hướng popstate sang ?tab=recipes&cuisine=US -> tự khôi phục đúng bộ lọc
    window.history.pushState({}, '', '/?tab=recipes&cuisine=US');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Món Mỹ' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
    });
  });

  it('renders semantic href links on Home category shortcuts and navigation drawer', async () => {
    render(<App />);
    expect(await screen.findByTestId('home-view')).toBeInTheDocument();

    const brand = screen.getByTestId('brand-home-btn');
    expect(brand.tagName).toBe('A');
    expect(brand).toHaveAttribute('href', '/');

    const quickEasy = screen.getByTestId('home-category-plate-quick-easy');
    expect(quickEasy.tagName).toBe('A');
    expect(quickEasy).toHaveAttribute('href', '/?tab=recipes&max=15');

    const vnHome = screen.getByTestId('home-category-plate-vietnamese-home');
    expect(vnHome.tagName).toBe('A');
    expect(vnHome).toHaveAttribute('href', '/?tab=recipes&cuisine=VN');

    fireEvent.click(screen.getByTestId('open-navigation-drawer'));
    expect(screen.getByTestId('drawer-nav-kitchen')).toHaveAttribute(
      'href',
      '/?tab=kitchen'
    );
    expect(screen.getByTestId('drawer-nav-favorites')).toHaveAttribute(
      'href',
      '/?tab=favorites'
    );
  });
});
