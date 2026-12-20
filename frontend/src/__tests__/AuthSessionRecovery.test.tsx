import { App } from '../App';
import { MOCK_MAIN_INGREDIENTS } from '../shared/api/mockData';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { apiGetWithFallback, apiPostWithFallback, getRegisteredAccessToken, registerAccessTokenGetter, registerUnauthorizedHandler } from '../shared/api/client';

const sdk = vi.hoisted(() => ({
  getSession: vi.fn(), signOut: vi.fn(), signInWithPassword: vi.fn(),
  onAuthStateChange: vi.fn(),
}));
vi.mock('../features/auth/supabaseClient', () => ({
  isSupabaseConfigured: () => true, getSupabaseClient: () => ({ auth: sdk }),
}));

const session = { access_token: 'test-token-a', user: { id: 'a', email: 'a@example.com', user_metadata: { display_name: 'A' } } };

function Harness() {
  const auth = useAuth();
  const [loggedOut, setLoggedOut] = useState(false);
  return <>
    <p data-testid="user">{auth.user?.id ?? 'guest'}</p>
    <p data-testid="notice">{auth.authNotice}</p>
    <p data-testid="reauth">{String(auth.isAuthModalOpen)}</p>
    <p data-testid="logout-completed">{String(loggedOut)}</p>
    <button onClick={() => { void auth.signOut().then(() => setLoggedOut(true)); }}>Logout</button>
    <button onClick={() => { void auth.signInWithPassword('a@example.com', 'test-password'); }}>Login</button>
  </>;
}

beforeEach(() => {
  vi.resetAllMocks();
  window.sessionStorage.clear();
  vi.stubEnv('VITE_API_MOCK_MODE', 'false');
  sdk.getSession.mockResolvedValue({ data: { session } });
  sdk.signInWithPassword.mockResolvedValue({ data: { session: { ...session, access_token: 'test-token-renewed' } }, error: null });
  sdk.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
});
afterEach(() => {
  cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs();
  registerAccessTokenGetter(null); registerUnauthorizedHandler(null);
});

describe('Session recovery', () => {
  it.each(['a', 'b'])('waits for Supabase before restoring a draft owned by %s', async ownerId => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');
    window.history.replaceState(null, '', '/?tab=kitchen');
    const key = 'foodvision_kitchen_draft_v1';
    const saved = JSON.stringify({ ownerId, selectedIngredients: [MOCK_MAIN_INGREDIENTS[0]] });
    window.sessionStorage.setItem(key, saved);
    let resume!: () => void;
    sdk.getSession.mockReturnValue(new Promise(resolve => {
      resume = () => resolve({ data: { session } });
    }));
    render(<App />);
    expect(window.sessionStorage.getItem(key)).toBe(saved);
    expect(screen.queryByTestId('floating-basket-dock')).toBeNull();
    await act(async () => resume());
    expect(await screen.findByTestId('floating-basket-dock')).toHaveTextContent(
      ownerId === 'a' ? '1 nguyên liệu' : 'Chưa có nguyên liệu'
    );
  });
  it('requests reauthentication without losing the current identity or replaying a failed write', async () => {
    render(<AuthProvider><Harness /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('a'));
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'EXPIRED', message: 'expired' }), {
      status: 401, headers: { 'Content-Type': 'application/json' },
    }));
    vi.stubGlobal('fetch', fetchMock);
    await act(async () => {
      await expect(apiPostWithFallback('/feedback', {}, () => ({}))).rejects.toMatchObject({ status: 401 });
    });
    expect(screen.getByTestId('user')).toHaveTextContent('a');
    expect(screen.getByTestId('notice')).toHaveTextContent('bản nháp');
    expect(screen.getByTestId('reauth')).toHaveTextContent('true');
    expect(getRegisteredAccessToken()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    act(() => sdk.onAuthStateChange.mock.calls[0][0]('TOKEN_REFRESHED', session));
    expect(getRegisteredAccessToken()).toBeNull();
    expect(screen.getByTestId('notice')).toHaveTextContent('bản nháp');
    fireEvent.click(screen.getByText('Login'));
    await waitFor(() => expect(getRegisteredAccessToken()).toBe('test-token-renewed'));
    expect(screen.getByTestId('notice')).toBeEmptyDOMElement();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('ignores a delayed unauthorized response sent under a different token', async () => {
    let token = 'old-token';
    registerAccessTokenGetter(() => token);
    const expired = vi.fn();
    registerUnauthorizedHandler(expired);
    let resolve!: (value: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((yes) => { resolve = yes; })));
    const pending = apiGetWithFallback('/favorites', {}, () => ({}));
    token = 'new-token';
    resolve(new Response('{}', { status: 401, headers: { 'Content-Type': 'application/json' } }));
    await expect(pending).rejects.toMatchObject({ status: 401 });
    expect(expired).not.toHaveBeenCalled();
  });

  it('finishes local logout within 1.5 seconds and rejects old session restoration', async () => {
    vi.useFakeTimers();
    let resolveSession!: (value: { data: { session: typeof session } }) => void;
    sdk.getSession.mockReturnValue(new Promise((resolve) => { resolveSession = resolve; }));
    sdk.signOut.mockReturnValue(new Promise(() => {}));
    render(<AuthProvider><Harness /></AuthProvider>);
    fireEvent.click(screen.getByText('Logout'));
    await act(async () => vi.advanceTimersByTimeAsync(1500));
    expect(screen.getByTestId('logout-completed')).toHaveTextContent('true');
    await act(async () => resolveSession({ data: { session } }));
    const listener = sdk.onAuthStateChange.mock.calls[0][0];
    act(() => listener('TOKEN_REFRESHED', session));
    expect(screen.getByTestId('user')).toHaveTextContent('guest');
    expect(getRegisteredAccessToken()).toBeNull();
  });

  it('does not let a pending sign-in restore the session after an explicit logout', async () => {
    sdk.getSession.mockResolvedValue({ data: { session: null } });
    sdk.signOut.mockResolvedValue({ error: null });
    let resolveLogin!: (value: { data: { session: typeof session }; error: null }) => void;
    sdk.signInWithPassword.mockReturnValue(new Promise((resolve) => { resolveLogin = resolve; }));
    render(<AuthProvider><Harness /></AuthProvider>);
    fireEvent.click(screen.getByText('Login'));
    fireEvent.click(screen.getByText('Logout'));
    await waitFor(() => expect(screen.getByTestId('logout-completed')).toHaveTextContent('true'));
    await act(async () => resolveLogin({ data: { session }, error: null }));
    act(() => sdk.onAuthStateChange.mock.calls[0][0]('SIGNED_IN', session));
    expect(screen.getByTestId('user')).toHaveTextContent('guest');
    expect(getRegisteredAccessToken()).toBeNull();
  });
});
