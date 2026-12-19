import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Home,
  Search,
  UserRound,
  UtensilsCrossed,
  WifiOff,
} from 'lucide-react';
import { AppLink } from '../ui';
import { buildSpaceUrl } from '../utils/appRoutes';
import { useOnlineStatus } from '../utils/useOnlineStatus';
import { RecipeSearchBox } from './RecipeSearchBox';
import { isForceMockMode } from '../api/client';
import { useAuth } from '../../features/auth/AuthContext';
import {
  NavigationSpace,
  SiteNavigationDrawer,
} from './SiteNavigationDrawer';

export type ActiveTab = NavigationSpace;

export interface AppLayoutProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  selectedMainCount: number;
  favoritesCount?: number;
  isVerifiedAdmin?: boolean;
  isDetailView?: boolean;
  quickSearchQuery?: string;
  onQuickSearchChange?: (query: string) => void;
  onQuickSearchSubmit?: (query: string) => void;
  onQuickSearchSelectRecipe?: (recipeId: string) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeTab,
  onTabChange,
  selectedMainCount,
  favoritesCount = 0,
  isVerifiedAdmin = false,
  isDetailView = false,
  quickSearchQuery = '',
  onQuickSearchChange,
  onQuickSearchSubmit,
  onQuickSearchSelectRecipe,
  children,
}) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const isOnline = useOnlineStatus();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const mobileNavRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof document === 'undefined') return;
    const syncHeight = () => {
      const h = Math.round(header.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--fv-header-height', `${h}px`);
      }
    };
    syncHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncHeight);
    observer.observe(header);
    return () => observer.disconnect();
  }, [isOnline]);

  const isMarketingPage = !isDetailView && activeTab === 'home';
  const isKitchenPage = !isDetailView && activeTab === 'kitchen';
  useEffect(() => {
    const nav = mobileNavRef.current;
    const footer = footerRef.current;
    if (!isKitchenPage || !nav || !footer) return;
    const root = document.documentElement;
    const syncFooter = () => {
      const visible = Math.max(0, Math.ceil(window.innerHeight - footer.getBoundingClientRect().top));
      root.style.setProperty('--fv-kitchen-footer-visible', `${visible}px`);
    };
    const syncNavHeight = () => {
      // The border box includes safe-area padding and changes with browser zoom.
      const height = Math.ceil(nav.getBoundingClientRect().height);
      root.style.setProperty('--fv-kitchen-nav-height', `${height}px`);
    };
    syncNavHeight();
    syncFooter();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      syncNavHeight();
      syncFooter();
    });
    observer?.observe(nav, { box: 'border-box' });
    observer?.observe(document.body);
    observer?.observe(footer);
    window.addEventListener('scroll', syncFooter, { passive: true });
    window.addEventListener('resize', syncFooter);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', syncFooter);
      window.removeEventListener('resize', syncFooter);
      root.style.removeProperty('--fv-kitchen-footer-visible');
      root.style.removeProperty('--fv-kitchen-nav-height');
    };
  }, [isKitchenPage]);
  const showHeaderQuickSearch = Boolean(
    onQuickSearchChange &&
      (isDetailView || (activeTab !== 'recipes' && activeTab !== 'kitchen'))
  );
  const userInitial = (user?.displayName || user?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-x-clip text-ink ${
        isKitchenPage ? 'fv-kitchen-shell bg-kitchen-bg' : 'bg-canvas'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-toast focus:rounded-control-sm focus:bg-surface focus:px-4 focus:py-2.5 focus:font-semibold focus:shadow-card"
      >
        Đến nội dung chính
      </a>

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          data-testid="offline-status-banner"
          className="border-b border-warning-border bg-warning-soft px-4 py-2 text-center text-[13px] font-medium text-warning-text"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <span>
              Đang mất kết nối mạng · Công thức đang mở vẫn xem được, các thao tác
              tìm kiếm mới hoặc lưu thay đổi sẽ hoạt động lại khi có Internet.
            </span>
          </span>
        </div>
      )}

      {isForceMockMode() && (
        <div
          role="status"
          className="border-b border-border bg-warm px-4 py-1.5 text-center text-[13px] text-muted"
        >
          Chế độ trải nghiệm · Dữ liệu mẫu minh họa, chưa phản ánh tủ bếp hoặc
          tài khoản thực tế.
        </div>
      )}

      {/* HEADER ĐỒNG NHẤT TOÀN ỨNG DỤNG */}
      <header
        ref={headerRef}
        className="sticky top-0 z-sticky border-b border-border/90 bg-canvas/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 lg:gap-6">
            <AppLink
              href={buildSpaceUrl('home')}
              data-testid="brand-home-btn"
              onNavigate={() => onTabChange('home')}
              className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-control-sm px-1 text-left transition hover:opacity-85"
            >
              <span className="font-serif text-[25px] font-bold tracking-tight text-primary sm:text-[28px]">
                FoodVision
              </span>
            </AppLink>

            <nav
              aria-label="Điều hướng chính"
              className="hidden items-center gap-1 md:flex"
            >
              {(
                [
                  ['home', 'Trang chủ'],
                  ['kitchen', 'Hôm nay nấu gì?'],
                  ['recipes', 'Công thức'],
                ] as const
              ).map(([space, label]) => {
                const isCurrent = !isDetailView && activeTab === space;
                return (
                  <AppLink
                    key={space}
                    href={buildSpaceUrl(space)}
                    aria-current={isCurrent ? 'page' : undefined}
                    onNavigate={() => onTabChange(space)}
                    className={`inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-control-sm px-3 text-[14px] font-semibold transition lg:px-3.5 ${
                      isCurrent
                        ? 'bg-surface text-primary shadow-sm ring-1 ring-border'
                        : 'text-muted hover:bg-warm/70 hover:text-ink'
                    }`}
                  >
                    <span>{label}</span>
                  </AppLink>
                );
              })}
            </nav>
          </div>

          {/* Phải: Tìm công thức theo tên món (nhất quán trên mọi màn ngoài kho công thức) + Nút Tài khoản */}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5 sm:flex-initial">
            {showHeaderQuickSearch && (
              <div className="hidden sm:block sm:w-52 lg:w-72">
                <RecipeSearchBox
                  compact
                  value={quickSearchQuery}
                  onSubmit={(query) => onQuickSearchSubmit?.(query)}
                  onSelectRecipeId={onQuickSearchSelectRecipe}
                  label="Tìm nhanh công thức trên thanh đầu trang"
                  placeholder="Tìm món theo tên…"
                />
              </div>
            )}

            {activeTab !== 'recipes' &&
              (isDetailView || activeTab !== 'kitchen') && (
              <AppLink
                href={buildSpaceUrl('recipes')}
                aria-label="Tìm trong kho công thức"
                onNavigate={() => {
                  onQuickSearchChange?.('');
                  onTabChange('recipes');
                }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-strong bg-surface text-ink transition hover:border-primary hover:text-primary sm:hidden"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </AppLink>
            )}

            {!isAuthenticated && (
              <button
                type="button"
                data-testid="header-direct-signin-btn"
                onClick={() => openAuthModal('signin')}
                className="hidden h-11 shrink-0 items-center gap-2 rounded-control border border-border-strong bg-surface px-3.5 text-[13.5px] font-semibold text-ink transition hover:border-primary hover:bg-primary-soft/50 hover:text-primary lg:inline-flex"
              >
                <UserRound className="h-[17px] w-[17px]" aria-hidden="true" />
                <span>Đăng nhập</span>
              </button>
            )}

            <button
              ref={menuTriggerRef}
              type="button"
              id="open-navigation"
              data-testid="open-navigation-drawer"
              aria-controls="site-navigation"
              aria-expanded={isDrawerOpen}
              aria-haspopup="dialog"
              onClick={() => setIsDrawerOpen(true)}
              className={`group relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-strong bg-surface text-ink transition hover:border-ink hover:bg-warm/55 ${
                isAuthenticated
                  ? 'lg:w-auto lg:gap-2 lg:px-3.5'
                  : 'lg:hidden'
              }`}
            >
              <svg
                className="lg:hidden"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span
                id="navigation-trigger-mobile"
                className="sr-only lg:hidden"
              >
                Mở menu điều hướng
              </span>

              {isAuthenticated && user ? (
                <>
                  <span
                    aria-hidden="true"
                    className="hidden h-6 w-6 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white lg:inline-flex"
                  >
                    {userInitial}
                  </span>
                  <span
                    id="navigation-trigger-desktop"
                    className="hidden max-w-[120px] truncate text-[13.5px] font-semibold lg:inline"
                  >
                    {user.displayName || 'Tài khoản'}
                  </span>
                </>
              ) : (
                <span
                  id="navigation-trigger-desktop"
                  className="sr-only"
                >
                  Tài khoản
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <SiteNavigationDrawer
        isOpen={isDrawerOpen}
        activeSpace={activeTab}
        selectedMainCount={selectedMainCount}
        favoritesCount={favoritesCount}
        isVerifiedAdmin={isVerifiedAdmin}
        triggerRef={menuTriggerRef}
        onClose={() => setIsDrawerOpen(false)}
        onSelectSpace={(space) => onTabChange(space)}
        onHandoffToAuth={(view) => openAuthModal(view)}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className={`relative z-10 mx-auto min-h-[calc(100vh-4.375rem)] w-full flex-1 px-4 pt-4 sm:px-6 lg:px-8 ${
          isKitchenPage ? 'max-w-[1152px] pb-44 md:pb-36' : 'max-w-7xl'
        } ${
          isKitchenPage ? '' : isDetailView ? 'pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        {children}
      </main>

      {/* MARKETING FOOTER GỌN 2 CỘT VS COMPACT APP FOOTER */}
      {isMarketingPage ? (
        <footer className="relative z-10 mt-8 border-t border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
              <div className="md:col-span-5">
                <span className="font-serif text-[22px] font-bold tracking-tight text-primary">
                  FoodVision
                </span>
                <p className="mt-1.5 max-w-[40ch] text-[13.5px] leading-relaxed text-muted">
                  Trợ lý bếp thông minh giúp gia đình Việt tận dụng nguyên liệu
                  sẵn có và lên thực đơn tròn vị mỗi ngày.
                </p>
              </div>

              <div className="md:col-span-7 md:text-right">
                <p className="inline-block max-w-[54ch] text-left text-[13px] leading-relaxed text-muted md:text-right">
                  Thông tin dinh dưỡng mang tính tham khảo từ công thức đã kiểm
                  duyệt và không thay thế việc kiểm tra nhãn dị ứng thực tế
                  trước khi nấu.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-border pt-4 text-[12.5px] text-muted sm:flex-row">
              <span>© 2026 FoodVision AI.</span>
              <a
                href="/recipes/CREDITS.md"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center underline underline-offset-2 transition hover:text-primary sm:min-h-[32px]"
              >
                Nguồn &amp; giấy phép ảnh
              </a>
            </div>
          </div>
        </footer>
      ) : (
        <footer
          ref={footerRef}
          data-testid="compact-app-footer"
          className="relative z-10 mt-6 border-t border-border bg-surface"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-[13px] text-muted sm:flex-row sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="font-serif text-[17px] font-bold text-primary">
                FoodVision
              </span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span>
                Công thức kiểm duyệt · Luôn kiểm tra định lượng &amp; thành phần
                dị ứng trước khi nấu
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium">
              <a
                href="/recipes/CREDITS.md"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center underline underline-offset-2 hover:text-primary sm:min-h-[36px]"
              >
                Nguồn &amp; giấy phép ảnh
              </a>
            </div>
          </div>
        </footer>
      )}
      {/* THANH ĐIỀU HƯỚNG ĐÁY CHO DI ĐỘNG (< md), ẨN KHI ĐANG Ở CHI TIẾT CÔNG THỨC ĐỂ TRÁNH ĐÈ THANH NẤU */}
      {!isDetailView && (
        <nav
          ref={mobileNavRef}
          aria-label="Điều hướng nhanh di động"
          data-testid="mobile-bottom-nav"
          className="fv-mobile-bottom-nav fixed inset-x-0 bottom-0 z-sticky border-t border-border bg-surface/95 pt-1.5 shadow-[0_-6px_20px_rgba(36,33,29,0.08)] backdrop-blur-sm md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-3 gap-1">
            {(
              [
                {
                  space: 'home' as const,
                  label: 'Trang chủ',
                  icon: <Home className="h-[18px] w-[18px]" aria-hidden="true" />,
                },
                {
                  space: 'kitchen' as const,
                  label: 'Tủ bếp',
                  icon: <UtensilsCrossed className="h-[18px] w-[18px]" aria-hidden="true" />,
                },
                {
                  space: 'recipes' as const,
                  label: 'Công thức',
                  icon: <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />,
                },
              ]
            ).map((item) => {
              const isCurrent = activeTab === item.space;
              return (
                <AppLink
                  key={item.space}
                  href={buildSpaceUrl(item.space)}
                  aria-current={isCurrent ? 'page' : undefined}
                  onNavigate={() => onTabChange(item.space)}
                  className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-control-sm px-2 py-1 text-[12px] font-semibold transition ${
                    isCurrent
                      ? 'bg-primary-soft text-primary-hover'
                      : 'text-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  <span className="relative inline-flex items-center justify-center">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </AppLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
