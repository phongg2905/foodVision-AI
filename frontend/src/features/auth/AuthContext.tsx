import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setAuthAccessToken } from '../../shared/api/client';
import { UserPreferencesView } from '../../shared/api/types';
import {
  addUserFavorite,
  getUserPreferences,
  listUserFavorites,
  removeUserFavorite,
  updateUserPreferences,
} from '../../shared/api/userFeaturesApi';

export interface AuthUser {
  id: string;
  displayName: string;
  email: string;
  role: 'user' | 'admin';
  token: string;
}

export const DEMO_USERS: Record<'userA' | 'userB' | 'admin', AuthUser> = {
  userA: {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    displayName: 'Minh Anh (Thành viên)',
    email: 'minhanh@foodvision.local',
    role: 'user',
    token: 'user:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  },
  userB: {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    displayName: 'Hoàng Nam (Dị ứng hải sản)',
    email: 'hoangnam@foodvision.local',
    role: 'user',
    token: 'user:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  },
  admin: {
    id: '00000000-0000-4000-8000-000000000001',
    displayName: 'Biên tập viên (Admin)',
    email: 'editorial-seed@foodvision.local',
    role: 'admin',
    token: 'user:00000000-0000-4000-8000-000000000001',
  },
};

const AUTH_USER_STORAGE_KEY = 'foodvision_auth_user_v1';

interface AuthContextValue {
  user: AuthUser | null;
  preferences: UserPreferencesView | null;
  favoriteIds: Set<string>;
  signInAsDemo: (persona: 'userA' | 'userB' | 'admin') => void;
  signInWithSupabaseEmail: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  refreshUserState: () => Promise<void>;
  savePreferences: (
    next: Parameters<typeof updateUserPreferences>[0]
  ) => Promise<UserPreferencesView>;
  toggleFavorite: (recipeId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage?.getItem(AUTH_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed?.id && parsed?.token) {
      setAuthAccessToken(parsed.token);
      return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());
  const [preferences, setPreferences] = useState<UserPreferencesView | null>(
    null
  );
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());

  const refreshUserState = useCallback(async () => {
    if (!user) {
      setPreferences(null);
      setFavoriteIds(new Set());
      return;
    }
    try {
      const [prefs, favs] = await Promise.all([
        getUserPreferences().catch(() => null),
        listUserFavorites(50, 0).catch(() => null),
      ]);
      if (prefs) setPreferences(prefs);
      if (favs) {
        setFavoriteIds(new Set(favs.items.map((item) => item.recipe_id)));
      }
    } catch {
      // Non-fatal in guest/offline mode
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setAuthAccessToken(user.token);
      void refreshUserState();
    } else {
      setAuthAccessToken(null);
      setPreferences(null);
      setFavoriteIds(new Set());
    }
  }, [user, refreshUserState]);

  const persistUser = (nextUser: AuthUser | null) => {
    setAuthAccessToken(nextUser?.token ?? null);
    setUser(nextUser);
    if (typeof window === 'undefined') return;
    try {
      if (nextUser) {
        window.sessionStorage?.setItem(
          AUTH_USER_STORAGE_KEY,
          JSON.stringify(nextUser)
        );
      } else {
        window.sessionStorage?.removeItem(AUTH_USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage error
    }
  };

  const signInAsDemo = useCallback((persona: 'userA' | 'userB' | 'admin') => {
    persistUser(DEMO_USERS[persona]);
  }, []);

  const signInWithSupabaseEmail = useCallback(
    async (email: string, password: string) => {
      const sbUrl = import.meta.env?.VITE_SUPABASE_URL as string | undefined;
      const sbKey = import.meta.env?.VITE_SUPABASE_ANON_KEY as
        | string
        | undefined;
      if (!sbUrl || !sbKey) {
        throw new Error(
          'Chưa cấu hình VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Vui lòng chọn nhanh tài khoản Demo bên dưới.'
        );
      }
      const res = await fetch(
        `${sbUrl.replace(/\/+$/, '')}/auth/v1/token?grant_type=password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: sbKey,
          },
          body: JSON.stringify({ email, password }),
        }
      );
      if (!res.ok) {
        throw new Error('Email hoặc mật khẩu không chính xác.');
      }
      const body = (await res.json()) as {
        access_token: string;
        user?: { id?: string; email?: string; user_metadata?: { display_name?: string } };
      };
      const uid = body.user?.id ?? 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
      persistUser({
        id: uid,
        displayName:
          body.user?.user_metadata?.display_name ||
          body.user?.email?.split('@')[0] ||
          'Thành viên',
        email: body.user?.email ?? email,
        role:
          uid === '00000000-0000-4000-8000-000000000001' ? 'admin' : 'user',
        token: body.access_token,
      });
    },
    []
  );

  const signOut = useCallback(() => {
    persistUser(null);
  }, []);

  const savePreferences = useCallback(
    async (next: Parameters<typeof updateUserPreferences>[0]) => {
      const saved = await updateUserPreferences(next);
      setPreferences(saved);
      return saved;
    },
    []
  );

  const toggleFavorite = useCallback(
    async (recipeId: string): Promise<boolean> => {
      if (!user) return false;
      const currentlyFav = favoriteIds.has(recipeId);
      if (currentlyFav) {
        await removeUserFavorite(recipeId);
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(recipeId);
          return next;
        });
        return false;
      }
      await addUserFavorite(recipeId);
      setFavoriteIds((prev) => new Set(prev).add(recipeId));
      return true;
    },
    [user, favoriteIds]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        favoriteIds,
        signInAsDemo,
        signInWithSupabaseEmail,
        signOut,
        refreshUserState,
        savePreferences,
        toggleFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      preferences: null,
      favoriteIds: new Set(),
      signInAsDemo: () => undefined,
      signInWithSupabaseEmail: async () => undefined,
      signOut: () => undefined,
      refreshUserState: async () => undefined,
      savePreferences: async () => {
        throw new Error('AuthProvider chưa được khởi tạo.');
      },
      toggleFavorite: async () => false,
    };
  }
  return ctx;
}
