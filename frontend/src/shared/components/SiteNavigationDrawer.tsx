import React, { useEffect, useRef } from 'react';
import {
  BookOpen,
  Camera,
  ChevronRight,
  Heart,
  Home,
  LogOut,
  ShieldCheck,
  UserRound,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { AppLink } from '../ui';
import { buildSpaceUrl } from '../utils/appRoutes';

export type NavigationSpace =
  | 'home'
  | 'recipes'
  | 'catalog'
  | 'kitchen'
  | 'recommendations'
  | 'favorites'
  | 'history'
  | 'preferences'
  | 'account'
  | 'admin';

export interface SiteNavigationDrawerProps {
  isOpen: boolean;
  activeSpace: NavigationSpace;
  selectedMainCount: number;
  favoritesCount?: number;
  isVerifiedAdmin?: boolean;
  onClose: (restoreFocus?: boolean) => void;
  onSelectSpace: (space: NavigationSpace) => void;
  onHandoffToAuth: (view?: 'signin' | 'signup') => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

function safeShowModal(dialog: HTMLDialogElement): void {
  if (dialog.open) return;
  if (typeof dialog.showModal === 'function') {
    try {
      dialog.showModal();
      return;
    } catch {
      // Dự phòng môi trường kiểm thử jsdom
    }
  }
  dialog.setAttribute('open', '');
}

function safeCloseModal(dialog: HTMLDialogElement): void {
  if (!dialog.open && !dialog.hasAttribute('open')) return;
  if (typeof dialog.close === 'function') {
    try {
      dialog.close();
      return;
    } catch {
      // Dự phòng môi trường kiểm thử jsdom
    }
  }
  dialog.removeAttribute('open');
}

interface DrawerNavItem {
  key: NavigationSpace;
  testId: string;
  label: string;
  icon: React.ReactNode;
  isCurrent: boolean;
  badgeCount?: number;
}

export const SiteNavigationDrawer: React.FC<SiteNavigationDrawerProps> = ({
  isOpen,
  activeSpace,
  favoritesCount = 0,
  isVerifiedAdmin = false,
  onClose,
  onSelectSpace,
  onHandoffToAuth,
  triggerRef,
}) => {
  const { user, isAuthenticated, signOut } = useAuth();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const restoreFocusRef = useRef<boolean>(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      restoreFocusRef.current = true;
      const shouldLockScroll =
        typeof window === 'undefined' || window.innerWidth < 1024;
      const prevOverflow = document.body.style.overflow;
      if (shouldLockScroll) {
        document.body.style.overflow = 'hidden';
      }
      safeShowModal(dialog);
      if (bodyScrollRef.current) {
        bodyScrollRef.current.scrollTop = 0;
      }

      const handleBackdropClick = (e: MouseEvent) => {
        if (e.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        ) {
          restoreFocusRef.current = true;
          onCloseRef.current(true);
        }
      };
      dialog.addEventListener('click', handleBackdropClick);

      return () => {
        dialog.removeEventListener('click', handleBackdropClick);
        if (shouldLockScroll) {
          document.body.style.overflow = prevOverflow;
        }
      };
    }

    safeCloseModal(dialog);
    if (restoreFocusRef.current) {
      triggerRef?.current?.focus({ preventScroll: true });
    }
    return undefined;
  }, [isOpen, triggerRef]);

  const handleRequestClose = (restoreFocus = true) => {
    restoreFocusRef.current = restoreFocus;
    onClose(restoreFocus);
  };

  const handleNavigateSpace = (space: NavigationSpace) => {
    restoreFocusRef.current = false;
    onClose(false);
    onSelectSpace(space);
  };

  const handleOpenAuthHandoff = () => {
    restoreFocusRef.current = false;
    onClose(false);
    onHandoffToAuth('signin');
  };

  const handleSignOutClick = async () => {
    await signOut();
    handleRequestClose(true);
  };

  const isHomeActive = activeSpace === 'home' || activeSpace === 'catalog';
  const isKitchenActive =
    activeSpace === 'kitchen' || activeSpace === 'recommendations';
  const isPreferencesActive =
    activeSpace === 'preferences' || activeSpace === 'account';

  const primaryItems: DrawerNavItem[] = [
    {
      key: 'home',
      testId: 'drawer-nav-home',
      label: 'Trang chủ',
      icon: <Home className="h-[18px] w-[18px]" aria-hidden="true" />,
      isCurrent: isHomeActive,
    },
    {
      key: 'recipes',
      testId: 'drawer-nav-recipes',
      label: 'Công thức món ăn',
      icon: <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />,
      isCurrent: activeSpace === 'recipes',
    },
    {
      key: 'kitchen',
      testId: 'drawer-nav-kitchen',
      label: 'Hôm nay nấu gì?',
      icon: (
        <UtensilsCrossed className="h-[18px] w-[18px]" aria-hidden="true" />
      ),
      isCurrent: isKitchenActive,
    },
  ];

  const personalItems: DrawerNavItem[] = [
    {
      key: 'favorites',
      testId: 'drawer-nav-favorites',
      label: 'Món ăn yêu thích',
      icon: <Heart className="h-[18px] w-[18px]" aria-hidden="true" />,
      isCurrent: activeSpace === 'favorites',
      badgeCount: favoritesCount > 0 ? favoritesCount : undefined,
    },
    {
      key: 'history',
      testId: 'drawer-nav-history',
      label: 'Lịch sử quét ảnh',
      icon: <Camera className="h-[18px] w-[18px]" aria-hidden="true" />,
      isCurrent: activeSpace === 'history',
    },
    {
      key: 'preferences',
      testId: 'drawer-nav-preferences',
      label: 'Hồ sơ & Vị giác',
      icon: <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />,
      isCurrent: isPreferencesActive,
    },
  ];

  const userInitial = (user?.displayName || user?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  const renderNavRow = (item: DrawerNavItem) => (
    <AppLink
      key={item.key}
      href={buildSpaceUrl(item.key)}
      data-testid={item.testId}
      aria-current={item.isCurrent ? 'page' : undefined}
      onNavigate={() => handleNavigateSpace(item.key)}
      className={`group flex min-h-[44px] w-full items-center gap-3 rounded-control-sm px-3 py-2 text-left transition ${
        item.isCurrent
          ? 'bg-primary-soft text-primary-hover'
          : 'text-ink hover:bg-canvas'
      }`}
    >
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-chip transition ${
          item.isCurrent
            ? 'bg-primary text-white'
            : 'bg-warm text-muted group-hover:text-ink'
        }`}
      >
        {item.icon}
      </span>

      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
        {item.label}
      </span>

      {item.badgeCount !== undefined && (
        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[12px] font-bold text-white tabular-nums">
          {item.badgeCount}
        </span>
      )}

      <ChevronRight
        className={`h-4 w-4 shrink-0 transition ${
          item.isCurrent
            ? 'text-primary'
            : 'text-border-strong group-hover:text-ink'
        }`}
        aria-hidden="true"
      />
    </AppLink>
  );

  return (
    <dialog
      ref={dialogRef}
      id="site-navigation"
      data-testid="site-navigation-drawer"
      aria-label="Tài khoản và điều hướng"
      onCancel={(e) => {
        e.preventDefault();
        handleRequestClose(true);
      }}
      className="fv-site-navigation"
    >
      <div
        ref={bodyScrollRef}
        className="flex h-full flex-col overflow-y-auto overscroll-contain"
      >
        {/* TẦNG 1: THÔNG TIN TÀI KHOẢN TRÊN CÙNG + NÚT ĐÓNG GỌN */}
        <div
          data-testid="drawer-account-card"
          className="flex items-start justify-between gap-3 border-b border-border bg-canvas px-4 py-3.5"
        >
          {isAuthenticated && user ? (
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-serif text-[17px] font-bold text-white"
              >
                {userInitial}
              </span>
              <div className="min-w-0">
                <strong
                  data-testid="drawer-user-name"
                  className="block truncate text-[14.5px] font-bold text-ink"
                >
                  {user.displayName}
                </strong>
                <span
                  data-testid="drawer-user-email"
                  className="block truncate text-[12.5px] text-muted"
                >
                  {user.email}
                </span>
              </div>
            </div>
          ) : (
            <div className="min-w-0 pr-1">
              <p className="font-serif text-[18px] font-bold leading-snug text-ink">
                Tài khoản bếp gia đình
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                Đăng nhập để lưu món yêu thích, lịch sử quét và hồ sơ vị giác.
              </p>
            </div>
          )}

          <button
            type="button"
            data-testid="close-navigation-drawer"
            aria-label="Đóng menu điều hướng"
            onClick={() => handleRequestClose(true)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-chip text-muted transition hover:bg-warm hover:text-ink sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* TẦNG 2: DANH MỤC ĐIỀU HƯỚNG PHẲNG, KHÔNG CARD LỒNG */}
        <div className="flex flex-1 flex-col justify-between gap-3 p-3">
          <div className="space-y-1">
            <nav
              aria-label="Khám phá"
              className="grid gap-1 lg:hidden"
              data-testid="drawer-primary-navigation"
            >
              {primaryItems.map(renderNavRow)}
            </nav>

            <div
              role="separator"
              aria-hidden="true"
              className="my-2 h-px bg-border lg:hidden"
            />

            <nav
              aria-label="Không gian cá nhân"
              className={`grid gap-1 ${isAuthenticated ? '' : 'lg:hidden'}`}
            >
              <p className="px-3 pb-1 text-[12px] font-bold uppercase tracking-[0.06em] text-muted lg:hidden">
                Không gian cá nhân
              </p>
              {personalItems.map(renderNavRow)}
            </nav>

            {!isAuthenticated && (
              <div className="pt-1">
                <button
                  type="button"
                  data-testid="drawer-open-auth-btn"
                  onClick={handleOpenAuthHandoff}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control bg-primary px-4 py-2 text-[14px] font-semibold text-white transition hover:bg-primary-hover"
                >
                  Đăng nhập / Đăng ký
                </button>
              </div>
            )}
          </div>

          {/* TẦNG 3: QUẢN TRỊ (NẾU CÓ) & ĐĂNG XUẤT TÁCH BẰNG ĐƯỜNG KẺ MẢNH */}
          {isAuthenticated && user && (
            <div className="space-y-1.5 border-t border-border pt-2.5">
              {isVerifiedAdmin && (
                <AppLink
                  href={buildSpaceUrl('admin')}
                  data-testid="drawer-nav-admin"
                  onNavigate={() => handleNavigateSpace('admin')}
                  className="inline-flex min-h-[44px] w-full items-center justify-between rounded-control-sm bg-ink px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-ink-hover sm:min-h-[40px]"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Vào hệ thống Quản trị</span>
                  </span>
                  <span aria-hidden="true">→</span>
                </AppLink>
              )}

              <button
                type="button"
                data-testid="drawer-signout-btn"
                onClick={() => void handleSignOutClick()}
                className="inline-flex min-h-[44px] w-full items-center gap-2.5 rounded-control-sm px-3 py-2 text-left text-[13.5px] font-semibold text-danger transition hover:bg-danger-soft sm:min-h-[40px]"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};
