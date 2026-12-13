import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { registerAccessTokenGetter, registerUnauthorizedHandler } from '../../shared/api/client';
import {
  confirmDiscardDialog,
  getUnsavedGuardState,
} from '../../shared/utils/unsavedChangesGuard';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  provider: 'supabase' | 'dev-token';
}

export interface DevProfilePreset {
  key: 'user-a' | 'user-b' | 'admin';
  userId: string;
  email: string;
  displayName: string;
  description: string;
}

// Compile-time eliminable in production builds when VITE_ENABLE_DEV_AUTH is not enabled.
const DEV_AUTH_ENABLED =
  import.meta.env.DEV ||
  import.meta.env.MODE === 'test' ||
  import.meta.env.VITE_ENABLE_DEV_AUTH === 'true';

export const DEV_AUTH_STORAGE_KEY = 'foodvision_dev_auth_session_v1';

export const DEV_PROFILE_PRESETS: readonly DevProfilePreset[] =
  import.meta.env.DEV ||
  import.meta.env.MODE === 'test' ||
  import.meta.env.VITE_ENABLE_DEV_AUTH === 'true'
    ? [
      {
        key: 'user-a',
        userId: '00000000-0000-4000-8000-0000000000a1',
        email: 'minh.user-a@foodvision.local',
        displayName: 'Minh Anh',
        description:
          'Tài khoản người dùng A (kiểm thử lưu món, lịch sử & hồ sơ)',
      },
      {
        key: 'user-b',
        userId: '00000000-0000-4000-8000-0000000000b2',
        email: 'lan.user-b@foodvision.local',
        displayName: 'Lan Hương',
        description: 'Tài khoản người dùng B (kiểm thử cô lập dữ liệu SEC-01)',
      },
      {
        key: 'admin',
        userId: '00000000-0000-4000-8000-000000000001',
        email: 'editorial-seed@foodvision.local',
        displayName: 'FoodVision Editorial',
        description: 'Tài khoản Quản trị viên hệ thống (Admin seed ADR-011)',
      },
    ]
  : [];

export interface AuthActionResult {
  ok: boolean;
  message?: string;
}

export interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authNotice?: string | null;
  isSupabaseReady: boolean;
  isDevTokenAvailable: boolean;
  isAuthModalOpen: boolean;
  authModalInitialView: 'signin' | 'signup' | 'forgot';
  authModalContext?: string | null;
  openAuthModal: (
    initialView?: 'signin' | 'signup' | 'forgot',
    contextMessage?: string
  ) => void;
  closeAuthModal: () => void;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signUpWithPassword: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  signInWithDevPreset: (presetKey: DevProfilePreset['key']) => AuthActionResult;
  signInWithCustomDevUuid: (
    userId: string,
    label?: string
  ) => AuthActionResult;
  signOut: () => Promise<void>;
}

interface StoredDevSession {
  userId: string;
  email: string;
  displayName: string;
}

const SIGNED_OUT_KEY = 'foodvision_explicit_signout_v1';

function isExplicitlySignedOut(): boolean {
  try { return window.sessionStorage.getItem(SIGNED_OUT_KEY) === 'true'; } catch { return false; }
}

function rememberSignOut(value: boolean) {
  try { if (value) window.sessionStorage.setItem(SIGNED_OUT_KEY, 'true'); else window.sessionStorage.removeItem(SIGNED_OUT_KEY); } catch { /* session storage may be unavailable */ }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isDevEnvironment(): boolean {
  return DEV_AUTH_ENABLED;
}

function loadStoredDevSession(): StoredDevSession | null {
  if (!DEV_AUTH_ENABLED || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage?.getItem(DEV_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDevSession>;
    if (
      typeof parsed.userId === 'string' &&
      UUID_REGEX.test(parsed.userId.trim())
    ) {
      return {
        userId: parsed.userId.trim(),
        email:
          typeof parsed.email === 'string' && parsed.email.trim()
            ? parsed.email.trim()
            : `${parsed.userId.slice(0, 8)}@foodvision.local`,
        displayName:
          typeof parsed.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : 'Người dùng thử nghiệm',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredDevSession(session: StoredDevSession | null): void {
  if (!DEV_AUTH_ENABLED || typeof window === 'undefined') return;
  try {
    if (!session) {
      window.sessionStorage?.removeItem(DEV_AUTH_STORAGE_KEY);
    } else {
      window.sessionStorage?.setItem(
        DEV_AUTH_STORAGE_KEY,
        JSON.stringify(session)
      );
    }
  } catch {
    // Bỏ qua khi trình duyệt khóa sessionStorage
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initialDev = useRef(isExplicitlySignedOut() ? null : loadStoredDevSession()).current;
  const explicitSignOut = useRef(isExplicitlySignedOut());
  const authGeneration = useRef(0);
  const pendingSignOut = useRef<Promise<unknown> | null>(null);
  const authInFlight = useRef(false);
  const expiredToken = useRef<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const supabaseReady = isSupabaseConfigured();
  const devTokenAvailable = isDevEnvironment();

  const [user, setUser] = useState<AuthUser | null>(() =>
    initialDev
      ? {
        id: initialDev.userId,
        email: initialDev.email,
        displayName: initialDev.displayName,
        provider: 'dev-token',
      }
      : null
  );
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    initialDev ? `user:${initialDev.userId}` : null
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => supabaseReady && !initialDev
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalInitialView, setAuthModalInitialView] = useState<
    'signin' | 'signup' | 'forgot'
  >('signin');
  const [authModalContext, setAuthModalContext] = useState<string | null>(null);

  // Đồng bộ getter & handler trong useLayoutEffect (chạy sau commit, trước toàn bộ child useEffect, không tạo side-effect trong pha render)
  const latestTokenRef = useRef<string | null>(accessToken);
  const latestUser = useRef(user);
  const stableTokenGetter = useCallback(
    () =>
      explicitSignOut.current ||
      (expiredToken.current && expiredToken.current === latestTokenRef.current)
        ? null
        : latestTokenRef.current,
    []
  );

  useLayoutEffect(() => {
    latestTokenRef.current = accessToken;
    latestUser.current = user;
  }, [accessToken, user]);

  useLayoutEffect(() => {
    registerAccessTokenGetter(stableTokenGetter);
    registerUnauthorizedHandler((token) => {
      if (explicitSignOut.current || token !== latestTokenRef.current) return;
      authGeneration.current += 1;
      expiredToken.current = token;
      setAuthNotice('Phiên đăng nhập cần xác thực lại. Đăng nhập cùng tài khoản để tiếp tục bản nháp; thao tác chưa được tự động gửi lại.');
      setAuthModalInitialView('signin');
      setIsAuthModalOpen(true);
    });
    return () => {
      registerUnauthorizedHandler(null);
      registerAccessTokenGetter(null);
    };
  }, [stableTokenGetter]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    const initialGeneration = authGeneration.current;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted || explicitSignOut.current || initialGeneration !== authGeneration.current) return;
        const session = data.session;
        if (session?.user && session.access_token) {
          latestTokenRef.current = session.access_token;
          saveStoredDevSession(null);
          const metaName =
            typeof session.user.user_metadata?.display_name === 'string'
              ? session.user.user_metadata.display_name
              : '';
          const email = session.user.email ?? 'nguoi-dung@foodvision.vn';
          setAccessToken(session.access_token);
          setUser({
            id: session.user.id,
            email,
            displayName: metaName.trim() || email.split('@')[0],
            provider: 'supabase',
          });
        }
      })
      .catch(() => { })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!isMounted || explicitSignOut.current || loadStoredDevSession()) return;
        authGeneration.current += 1;
        if (session?.user && session.access_token) {
          if (expiredToken.current === session.access_token) return;
          expiredToken.current = null;
          setAuthNotice(null);
          saveStoredDevSession(null);
          const metaName =
            typeof session.user.user_metadata?.display_name === 'string'
              ? session.user.user_metadata.display_name
              : '';
          const email = session.user.email ?? 'nguoi-dung@foodvision.vn';
          latestTokenRef.current = session.access_token;
          setAccessToken(session.access_token);
          setUser({
            id: session.user.id,
            email,
            displayName: metaName.trim() || email.split('@')[0],
            provider: 'supabase',
          });
        } else if (!loadStoredDevSession()) {
          if (latestUser.current && latestTokenRef.current) {
            expiredToken.current = latestTokenRef.current;
            setAuthNotice('Phiên đăng nhập đã hết hạn. Đăng nhập cùng tài khoản để tiếp tục bản nháp.');
            setAuthModalInitialView('signin');
            setIsAuthModalOpen(true);
          } else {
            latestTokenRef.current = null;
            setAccessToken(null);
            setUser(null);
          }
        }
      }
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback(
    (
      initialView: 'signin' | 'signup' | 'forgot' = 'signin',
      contextMessage?: string
    ) => {
      setAuthModalInitialView(initialView);
      setAuthModalContext(contextMessage ?? null);
      setIsAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthModalContext(null);
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (authInFlight.current) return { ok: false, message: 'Đang xử lý yêu cầu tài khoản trước. Vui lòng chờ.' };
      authInFlight.current = true;
      try {
        if (pendingSignOut.current) return { ok: false, message: 'Đang hoàn tất đăng xuất phiên trước. Vui lòng thử đăng nhập lại sau giây lát.' };
        const trimmedEmail = email.trim();
        if (!trimmedEmail || !password) {
          return {
            ok: false,
            message: 'Vui lòng nhập đầy đủ địa chỉ email và mật khẩu.',
          };
        }

        const supabase = getSupabaseClient();
        if (!supabase) {
          return {
            ok: false,
            message:
              'Chưa cấu hình khóa VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Trong môi trường phát triển, bạn có thể chọn nhanh tài khoản thử nghiệm ngay bên dưới.',
          };
        }

        if (
          latestUser.current &&
          latestUser.current.email.toLowerCase() !== trimmedEmail.toLowerCase()
        ) {
          const guard = getUnsavedGuardState();
          if (
            guard.blockedByBusy ||
            (guard.dirty && !(await confirmDiscardDialog({ title: guard.title, message: guard.message })))
          ) {
            return {
              ok: false,
              message:
                'Đã giữ lại bản nháp. Đăng nhập cùng tài khoản hoặc lưu thay đổi trước khi đổi tài khoản.',
            };
          }
        }
        const generation = ++authGeneration.current;
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (generation !== authGeneration.current && explicitSignOut.current) return { ok: false };
        if (error || !data.session) {
          return {
            ok: false,
            message:
              error?.message ||
              'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.',
          };
        }

        authGeneration.current += 1;
        explicitSignOut.current = false;
        rememberSignOut(false);
        expiredToken.current = null;
        setAuthNotice(null);
        saveStoredDevSession(null);
        const metaName =
          typeof data.session.user.user_metadata?.display_name === 'string'
            ? data.session.user.user_metadata.display_name
            : '';
        const resolvedEmail = data.session.user.email ?? trimmedEmail;
        latestTokenRef.current = data.session.access_token;
        setAccessToken(data.session.access_token);
        setUser({
          id: data.session.user.id,
          email: resolvedEmail,
          displayName: metaName.trim() || resolvedEmail.split('@')[0],
          provider: 'supabase',
        });
        setIsAuthModalOpen(false);
        return { ok: true, message: 'Đăng nhập thành công.' };

      } finally { authInFlight.current = false; }
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string
    ): Promise<AuthActionResult> => {
      if (authInFlight.current) return { ok: false, message: 'Đang xử lý yêu cầu tài khoản trước. Vui lòng chờ.' };
      authInFlight.current = true;
      try {
        if (pendingSignOut.current) return { ok: false, message: 'Đang hoàn tất đăng xuất phiên trước. Vui lòng thử đăng nhập lại sau giây lát.' };
        const trimmedEmail = email.trim();
        if (!trimmedEmail || password.length < 6) {
          return {
            ok: false,
            message: 'Email hợp lệ và mật khẩu tối thiểu 6 ký tự là bắt buộc.',
          };
        }

        const supabase = getSupabaseClient();
        if (!supabase) {
          return {
            ok: false,
            message:
              'Chưa cấu hình khóa VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY trên môi trường hiện tại.',
          };
        }

        if (latestUser.current) {
          const guard = getUnsavedGuardState();
          if (
            guard.blockedByBusy ||
            (guard.dirty && !(await confirmDiscardDialog({ title: guard.title, message: guard.message })))
          ) {
            return {
              ok: false,
              message:
                'Đã giữ lại bản nháp. Lưu thay đổi trước khi tạo tài khoản khác.',
            };
          }
        }
        const generation = ++authGeneration.current;
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              display_name: displayName?.trim() || trimmedEmail.split('@')[0],
            },
          },
        });

        if (generation !== authGeneration.current && explicitSignOut.current) return { ok: false };
        if (error) {
          return {
            ok: false,
            message: error.message || 'Không thể đăng ký tài khoản mới.',
          };
        }

        if (data.session?.access_token && data.user) {
          explicitSignOut.current = false;
          rememberSignOut(false);
          expiredToken.current = null;
          setAuthNotice(null);
          saveStoredDevSession(null);
          latestTokenRef.current = data.session.access_token;
          setAccessToken(data.session.access_token);
          setUser({
            id: data.user.id,
            email: data.user.email ?? trimmedEmail,
            displayName: displayName?.trim() || trimmedEmail.split('@')[0],
            provider: 'supabase',
          });
          setIsAuthModalOpen(false);
          return { ok: true, message: 'Tạo tài khoản và đăng nhập thành công.' };
        }

        return {
          ok: true,
          message:
            'Đã gửi liên kết xác nhận tới hộp thư của bạn. Vui lòng kiểm tra email để hoàn tất kích hoạt.',
        };

      } finally { authInFlight.current = false; }
    },
    []
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        return {
          ok: false,
          message: 'Vui lòng nhập địa chỉ email đã đăng ký tài khoản.',
        };
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        return {
          ok: false,
          message:
            'Chưa cấu hình kết nối Supabase Auth để gửi thư khôi phục mật khẩu.',
        };
      }

      const redirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        redirectTo ? { redirectTo } : undefined
      );

      if (error) {
        return {
          ok: false,
          message:
            error.message || 'Chưa thể gửi yêu cầu đặt lại mật khẩu lúc này.',
        };
      }

      return {
        ok: true,
        message:
          'Nếu địa chỉ email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư của bạn.',
      };
    },
    []
  );

  const signInWithDevPreset = useCallback(
    (presetKey: DevProfilePreset['key']): AuthActionResult => {
      if (authInFlight.current || pendingSignOut.current) return { ok: false, message: 'Vui lòng chờ yêu cầu tài khoản trước hoàn tất.' };
      if (!devTokenAvailable) {
        return {
          ok: false,
          message: 'Chế độ Dev Token chỉ khả dụng ở môi trường phát triển.',
        };
      }
      const preset = DEV_PROFILE_PRESETS.find((item) => item.key === presetKey);
      if (!preset) {
        return { ok: false, message: 'Không tìm thấy cấu hình phiên thử.' };
      }

      const applyPreset = () => {
        const stored: StoredDevSession = {
          userId: preset.userId,
          email: preset.email,
          displayName: preset.displayName,
        };
        authGeneration.current += 1;
        explicitSignOut.current = false;
        rememberSignOut(false);
        expiredToken.current = null;
        setAuthNotice(null);
        saveStoredDevSession(stored);
        const nextToken = `user:${preset.userId}`;
        latestTokenRef.current = nextToken;
        setAccessToken(nextToken);
        setUser({
          id: preset.userId,
          email: preset.email,
          displayName: preset.displayName,
          provider: 'dev-token',
        });
        setIsAuthModalOpen(false);
      };

      if (latestUser.current && latestUser.current.id !== preset.userId) {
        const guard = getUnsavedGuardState();
        if (guard.blockedByBusy) {
          return { ok: false, message: 'Đã giữ lại bản nháp.' };
        }
        if (guard.dirty) {
          void confirmDiscardDialog({
            title: guard.title,
            message: guard.message,
          }).then((confirmed) => {
            if (confirmed) applyPreset();
          });
          return { ok: false, message: 'Đã giữ lại bản nháp.' };
        }
      }
      applyPreset();
      return { ok: true };
    },
    [devTokenAvailable]
  );

  const signInWithCustomDevUuid = useCallback(
    (userId: string, label?: string): AuthActionResult => {
      if (authInFlight.current || pendingSignOut.current) return { ok: false, message: 'Vui lòng chờ yêu cầu tài khoản trước hoàn tất.' };
      if (!devTokenAvailable) {
        return {
          ok: false,
          message: 'Chế độ Dev Token chỉ khả dụng ở môi trường phát triển.',
        };
      }
      const trimmed = userId.trim();
      if (!UUID_REGEX.test(trimmed)) {
        return {
          ok: false,
          message: 'Mã định danh người dùng phải đúng chuẩn UUID.',
        };
      }

      const applyCustomDev = () => {
        const displayName = label?.trim() || `Tài khoản ${trimmed.slice(0, 8)}`;
        const email = `${trimmed.slice(0, 8)}@foodvision.local`;
        authGeneration.current += 1;
        explicitSignOut.current = false;
        rememberSignOut(false);
        expiredToken.current = null;
        setAuthNotice(null);
        saveStoredDevSession({ userId: trimmed, email, displayName });
        const nextToken = `user:${trimmed}`;
        latestTokenRef.current = nextToken;
        setAccessToken(nextToken);
        setUser({
          id: trimmed,
          email,
          displayName,
          provider: 'dev-token',
        });
        setIsAuthModalOpen(false);
      };

      if (latestUser.current && latestUser.current.id !== trimmed) {
        const guard = getUnsavedGuardState();
        if (guard.blockedByBusy) {
          return { ok: false, message: 'Đã giữ lại bản nháp.' };
        }
        if (guard.dirty) {
          void confirmDiscardDialog({
            title: guard.title,
            message: guard.message,
          }).then((confirmed) => {
            if (confirmed) applyCustomDev();
          });
          return { ok: false, message: 'Đã giữ lại bản nháp.' };
        }
      }
      applyCustomDev();
      return { ok: true };
    },
    [devTokenAvailable]
  );

  const signOut = useCallback(async (): Promise<void> => {
    const guard = getUnsavedGuardState();
    if (guard.blockedByBusy) return;
    if (
      guard.dirty &&
      !(await confirmDiscardDialog({ title: guard.title, message: guard.message }))
    ) {
      return;
    }
    explicitSignOut.current = true;
    rememberSignOut(true);
    authGeneration.current += 1;
    expiredToken.current = null;
    saveStoredDevSession(null);
    latestTokenRef.current = null;
    latestUser.current = null;
    setAccessToken(null);
    setUser(null);
    setAuthNotice(null);
    setIsAuthModalOpen(false);
    setIsLoading(false);
    const supabase = getSupabaseClient();
    if (!supabase || pendingSignOut.current) return;
    // Local UI clears immediately; no old session may rehydrate after a delayed response.
    const operation = Promise.resolve().then(() => supabase.auth.signOut({ scope: 'local' })).catch(() => { });
    pendingSignOut.current = operation;
    void operation.finally(() => { if (pendingSignOut.current === operation) pendingSignOut.current = null; });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([operation, new Promise<void>((resolve) => { timer = setTimeout(resolve, 1500); })]);
    } finally { if (timer) clearTimeout(timer); }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isLoading,
      authNotice,
      isSupabaseReady: supabaseReady,
      isDevTokenAvailable: devTokenAvailable,
      isAuthModalOpen,
      authModalInitialView,
      authModalContext,
      openAuthModal,
      closeAuthModal,
      signInWithPassword,
      signUpWithPassword,
      requestPasswordReset,
      signInWithDevPreset,
      signInWithCustomDevUuid,
      signOut,
    }),
    [
      user,
      accessToken,
      isLoading,
      authNotice,
      supabaseReady,
      devTokenAvailable,
      isAuthModalOpen,
      authModalInitialView,
      authModalContext,
      openAuthModal,
      closeAuthModal,
      signInWithPassword,
      signUpWithPassword,
      requestPasswordReset,
      signInWithDevPreset,
      signInWithCustomDevUuid,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const FALLBACK_GUEST_AUTH: AuthContextValue = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  isSupabaseReady: false,
  isDevTokenAvailable: false,
  isAuthModalOpen: false,
  authModalInitialView: 'signin',
  authModalContext: null,
  openAuthModal: () => { },
  closeAuthModal: () => { },
  signInWithPassword: async () => ({
    ok: false,
    message: 'Chưa khởi tạo AuthProvider.',
  }),
  signUpWithPassword: async () => ({
    ok: false,
    message: 'Chưa khởi tạo AuthProvider.',
  }),
  requestPasswordReset: async () => ({
    ok: false,
    message: 'Chưa khởi tạo AuthProvider.',
  }),
  signInWithDevPreset: () => ({
    ok: false,
    message: 'Chưa khởi tạo AuthProvider.',
  }),
  signInWithCustomDevUuid: () => ({
    ok: false,
    message: 'Chưa khởi tạo AuthProvider.',
  }),
  signOut: async () => { },
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  return ctx ?? FALLBACK_GUEST_AUTH;
}
