import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { AuthProvider } from '../features/auth/AuthContext';
import { AdminCmsView } from '../features/admin/AdminCmsView';
import * as ingredientsApi from '../shared/api/ingredientsApi';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Phase 6 — Accessibility landmarks, headings & deferred catalog loading', () => {
  it('renders Catalog recipe cards as <h2> directly under <h1> with no skipped heading level', async () => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/?tab=recipes');

    const { container } = render(<App />);

    await screen.findByTestId('recipe-catalog-grid');
    const headings = Array.from(
      container.querySelectorAll('main h1, main h2, main h3, main h4')
    ).map((el) => Number(el.tagName[1]));

    expect(headings[0]).toBe(1);
    expect(headings.includes(2)).toBe(true);
    for (let i = 1; i < headings.length; i += 1) {
      expect(headings[i] - headings[i - 1]).toBeLessThanOrEqual(1);
    }

    // Sticky header requires overflow-x-clip (not overflow-x-hidden) and main reserves viewport height to avoid footer CLS
    const rootShell = container.firstElementChild as HTMLElement | null;
    const main = container.querySelector('main#main-content');
    expect(rootShell?.className).toContain('overflow-x-clip');
    expect(rootShell?.className).not.toContain('overflow-x-hidden');
    expect(main?.className).toContain('min-h-[calc(100vh-4.375rem)]');
  });

  it('wraps the unauthenticated Admin CMS gate in a <main> landmark with a single <h1>', async () => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');
    window.sessionStorage.clear();

    const { container } = render(
      <AuthProvider>
        <AdminCmsView onBackHome={() => {}} />
      </AuthProvider>
    );

    const gate = await screen.findByTestId('admin-login-gate');
    expect(gate.closest('main')).not.toBeNull();
    expect(container.querySelectorAll('main').length).toBe(1);
    expect(container.querySelectorAll('h1').length).toBe(1);
  });

  it('defers ingredient catalog fetches on guest Home and fetches them when entering Kitchen', async () => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');

    const mainSpy = vi.spyOn(ingredientsApi, 'searchMainIngredients');
    const pantrySpy = vi.spyOn(ingredientsApi, 'listPantryIngredients');

    render(<App />);
    await screen.findByTestId('recipe-catalog-grid');

    expect(mainSpy).not.toHaveBeenCalled();
    expect(pantrySpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('hero-open-kitchen-btn'));
    await screen.findByTestId('kitchen-studio-workspace');

    await waitFor(() => {
      expect(mainSpy).toHaveBeenCalledTimes(1);
      expect(pantrySpy).toHaveBeenCalledTimes(1);
    });
  });
});
