import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { runWithUnsavedGuard } from '../../shared/utils/unsavedChangesGuard';
import {
  ArrowLeft,
  BookOpen,
  Cpu,
  FileClock,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Tag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ApiClientError } from '../../shared/api/client';
import { listAdminRecipes } from '../../shared/api/adminApi';
import { AdminRecipesSection } from './AdminRecipesSection';
import { AdminIngredientsSection } from './AdminIngredientsSection';
import { AdminNutritionTagsSection } from './AdminNutritionTagsSection';
import { AdminAIModelsSection } from './AdminAIModelsSection';
import { AdminAuditLogsSection } from './AdminAuditLogsSection';

export interface AdminCmsViewProps {
  onBackHome: () => void;
}

type AdminSectionTab =
  | 'recipes'
  | 'ingredients'
  | 'nutrition-tags'
  | 'ai-models'
  | 'audit-logs';

type AccessState =
  | 'checking'
  | 'unauthenticated'
  | 'forbidden'
  | 'authorized'
  | 'error';

/**
 * Hệ thống Quản trị Độc lập (/admin — F6.5, FR-09a, SEC-03):
 * - Tách hoàn toàn khỏi AppLayout người dùng (không header nhà hàng, không lá trang trí).
 * - Giữ đồng bộ bảng màu ấm (#E8D8C6 / #F4EBDD / #FFF8F0 / #181512 / #B4490E) nhưng bố cục chuẩn Backoffice CMS:
 *   Sidebar trái cố định + Vùng bảng dữ liệu rộng bên phải.
 * - Tuyệt đối KHÔNG kiểm tra quyền từ localStorage; xác thực 100% qua /api/v1/admin/*.
 */
export const AdminCmsView: React.FC<AdminCmsViewProps> = ({ onBackHome }) => {
  const { user, accessToken, isAuthenticated, openAuthModal, signOut } =
    useAuth();
  const [accessState, setAccessState] = useState<AccessState>('checking');
  const [serverErrorMsg, setServerErrorMsg] = useState<string>('');
  const [activeSection, setActiveSection] =
    useState<AdminSectionTab>('recipes');
  const [accessRetry, setAccessRetry] = useState(0);
  const [auditRefreshTick, setAuditRefreshTick] = useState<number>(0);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] =
    useState<boolean>(false);
  const mobileSidebarRef = useManagedDialog(isMobileSidebarOpen, () =>
    setIsMobileSidebarOpen(false)
  );
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const desktop = window.matchMedia?.('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop?.matches) setIsMobileSidebarOpen(false); };
    desktop?.addEventListener('change', closeOnDesktop);
    return () => {
      desktop?.removeEventListener('change', closeOnDesktop);
    };
  }, [isMobileSidebarOpen]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      setAccessState('unauthenticated');
      return;
    }

    let isCancelled = false;
    const controller = new AbortController();
    setAccessState((previous) => previous === 'authorized' ? 'authorized' : 'checking');
    setServerErrorMsg('');

    listAdminRecipes(null, 1, 0, controller.signal)
      .then(() => {
        if (!isCancelled && !controller.signal.aborted) {
          setAccessState('authorized');
        }
      })
      .catch((err: unknown) => {
        if (
          isCancelled ||
          controller.signal.aborted ||
          (err &&
            typeof err === 'object' &&
            (err as { name?: string }).name === 'AbortError')
        ) {
          return;
        }
        if (err instanceof ApiClientError) {
          if (err.status === 401) {
            setAccessState('unauthenticated');
            return;
          }
          if (err.status === 403) {
            setAccessState('forbidden');
            setServerErrorMsg(err.message);
            return;
          }
        }
        setAccessState((previous) => previous === 'authorized' ? 'authorized' : 'error');
        setServerErrorMsg(
          err instanceof Error
            ? err.message
            : 'Không thể xác minh quyền quản trị với máy chủ.'
        );
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [isAuthenticated, accessToken, user?.id, accessRetry]);

  /* =========================================================================
     MÀN CHẮN ĐỘC LẬP KHI ĐANG KIỂM TRA / CHƯA ĐĂNG NHẬP / 403 FORBIDDEN
     ========================================================================= */
  if (accessState !== 'authorized') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-cms-canvas p-4 text-cms-ink">
        <div className="w-full max-w-md rounded-[18px] border border-cms-input-border bg-cms-surface p-7 text-center shadow-[0_20px_50px_rgba(24,21,18,0.12)]">
          {accessState === 'checking' && (
            <div data-testid="admin-checking-state" className="py-6">
              <p className="text-[17px] font-bold text-cms-ink">
                Đang xác minh phiên Quản trị viên...
              </p>
            </div>
          )}

          {accessState === 'unauthenticated' && (
            <div data-testid="admin-login-gate">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cms-accent-soft text-cms-primary">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-[22px] font-bold text-cms-ink">
                Hệ thống Quản trị FoodVision
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-cms-body">
                Vui lòng đăng nhập bằng tài khoản có vai trò Quản trị viên để
                truy cập khu vực biên tập nội dung và mô hình AI.
              </p>
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  data-testid="admin-open-auth-btn"
                  onClick={() => openAuthModal('signin')}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control-sm bg-cms-primary px-5 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover"
                >
                  Đăng nhập Quản trị viên
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control-sm border border-cms-input-border px-5 py-2 text-[13px] font-semibold text-cms-ink hover:border-cms-ink"
                >
                  ← Quay về trang người dùng
                </button>
              </div>
            </div>
          )}

          {accessState === 'forbidden' && (
            <div role="alert" data-testid="admin-forbidden-screen">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cms-danger-soft text-cms-danger">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-[22px] font-bold text-cms-ink">
                Từ chối quyền Quản trị (403)
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-cms-body">
                {serverErrorMsg ||
                  'Tài khoản hiện tại không có vai trò Quản trị viên được xác thực trên máy chủ.'}
              </p>
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  data-testid="admin-switch-account-btn"
                  onClick={() => openAuthModal('signin')}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control-sm bg-cms-primary px-5 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover"
                >
                  Đổi sang tài khoản Quản trị
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control-sm border border-cms-input-border px-5 py-2 text-[13px] font-semibold text-cms-ink hover:border-cms-ink"
                >
                  ← Về trang chủ FoodVision
                </button>
              </div>
            </div>
          )}

          {accessState === 'error' && (
            <div role="alert" data-testid="admin-error-screen">
              <h1 className="text-[20px] font-bold text-cms-ink">
                Chưa kết nối được máy chủ Quản trị
              </h1>
              <p className="mt-2 text-[13.5px] text-cms-body">
                {serverErrorMsg}
              </p>
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setAccessRetry((n) => n + 1)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control-sm border border-cms-control-border bg-cms-input px-4 text-[13.5px] font-semibold text-cms-ink transition hover:border-cms-ink"
                >
                  Thử xác minh lại
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control-sm bg-cms-primary px-5 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover"
                >
                  ← Về trang chủ
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  /* =========================================================================
     BỐ CỤC HỆ THỐNG QUẢN TRỊ CHUYÊN NGHIỆP (SIDEBAR TRÁI + WORKSPACE PHẢI)
     ========================================================================= */
  const navItems: Array<{
    id: AdminSectionTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'recipes',
      label: 'Công thức nấu ăn',
      icon: <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'ingredients',
      label: 'Danh mục Nguyên liệu',
      icon: <UtensilsCrossed className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'nutrition-tags',
      label: 'Nhãn Dinh dưỡng',
      icon: <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'ai-models',
      label: 'Mô hình AI & Nhãn lớp',
      icon: <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'audit-logs',
      label: 'Nhật ký Kiểm toán',
      icon: <FileClock className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
  ];

  const handleSelectNav = (tab: AdminSectionTab) => {
    if (tab === activeSection) {
      setIsMobileSidebarOpen(false);
      return;
    }
    runWithUnsavedGuard(() => {
      setActiveSection(tab);
      setIsMobileSidebarOpen(false);
    });
  };

  const sidebarContent = (
    <div className="fv-admin-sidebar flex h-full flex-col justify-between gap-6 overflow-y-auto overscroll-contain bg-cms-sidebar p-4 text-cms-ink">
      <div className="space-y-6">
        {/* Thương hiệu CMS */}
        <div className="flex items-center justify-between border-b border-cms-divider-strong px-2 pb-4 pt-1">
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-[23px] font-bold tracking-tight text-cms-primary">
              FoodVision
            </span>
            <span className="rounded-[6px] bg-cms-ink px-2 py-0.5 text-[12px] font-bold uppercase tracking-wider text-cms-surface">
              CMS
            </span>
          </div>
          <button
            type="button"
            aria-label="Đóng thanh bên"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-body hover:bg-cms-chip lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 5 Phân hệ Quản trị */}
        <nav aria-label="Điều hướng phân hệ quản trị" className="space-y-1">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`admin-tab-${item.id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectNav(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-control-sm px-3 py-2 text-left text-[13.5px] font-semibold transition sm:min-h-[42px] ${
                  active
                    ? 'bg-cms-primary text-white'
                    : 'text-cms-body-strong hover:bg-cms-chip hover:text-cms-ink'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Chân Sidebar: Hồ sơ Admin & Thoát */}
      <div className="space-y-2.5 border-t border-cms-divider-strong pt-4">
        <div className="rounded-control-sm border border-cms-input-border bg-cms-surface px-3 py-2.5">
          <strong className="block truncate text-[13px] font-bold text-cms-ink">
            {user?.displayName}
          </strong>
          <span className="block truncate text-[12px] text-cms-muted">
            {user?.email}
          </span>
        </div>

        <button
          type="button"
          data-testid="admin-back-home-btn"
          onClick={onBackHome}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-control-sm border border-cms-input-border bg-cms-surface px-3 py-1.5 text-[12.5px] font-semibold text-cms-ink transition hover:border-cms-ink sm:min-h-[38px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Về trang người dùng</span>
        </button>

        <button
          type="button"
          data-testid="admin-signout-btn"
          onClick={() => void signOut()}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-control-sm px-3 py-1.5 text-[12.5px] font-semibold text-cms-danger transition hover:bg-cms-chip sm:min-h-[38px]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Đăng xuất phiên</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-testid="admin-cms-workspace"
      className="min-h-screen overflow-x-hidden bg-cms-canvas text-cms-ink"
    >
      {serverErrorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13px] text-cms-danger"
        >
          <span>{serverErrorMsg}</span>
          <button
            type="button"
            className="min-h-[44px] rounded-chip border border-cms-danger-border bg-cms-surface px-3 font-semibold text-cms-danger hover:bg-cms-subtle sm:min-h-[34px]"
            onClick={() => setAccessRetry((n) => n + 1)}
          >
            Thử xác minh lại
          </button>
        </div>
      )}
      {/* Thanh đầu rút gọn trên màn hình nhỏ (< lg) */}
      <header className="flex items-center justify-between border-b border-cms-input-border bg-cms-sidebar px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="font-serif text-[21px] font-bold text-cms-primary">
            FoodVision
          </span>
          <span className="rounded-[5px] bg-cms-ink px-1.5 py-0.5 text-[12px] font-bold text-cms-surface">
            CMS
          </span>
        </div>
        <button
          type="button"
          aria-label="Mở menu quản trị"
          aria-expanded={isMobileSidebarOpen}
          aria-controls="admin-mobile-navigation"
          onClick={() => setIsMobileSidebarOpen(true)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-chip border border-cms-input-border bg-cms-surface text-cms-ink"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Ngăn kéo Sidebar trên Mobile */}
      {isMobileSidebarOpen && createPortal(
        <div
          ref={mobileSidebarRef}
          id="admin-mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Điều hướng quản trị"
          tabIndex={-1}
          className="fixed inset-0 z-drawer bg-cms-ink/45 lg:hidden"
        >
          <div className="h-full w-72 max-w-[calc(100%-32px)] border-r border-cms-input-border">
            {sidebarContent}
          </div>
        </div>, document.body
      )}

      <div className="flex min-h-screen">
        {/* Sidebar cố định bên trái trên Desktop */}
        <aside className="hidden w-64 shrink-0 border-r border-cms-input-border lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {/* Vùng làm việc chính bên phải */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            {activeSection === 'recipes' && (
              <AdminRecipesSection
                onMutated={() => setAuditRefreshTick((n) => n + 1)}
              />
            )}
            {activeSection === 'ingredients' && (
              <AdminIngredientsSection
                onMutated={() => setAuditRefreshTick((n) => n + 1)}
              />
            )}
            {activeSection === 'nutrition-tags' && (
              <AdminNutritionTagsSection
                onMutated={() => setAuditRefreshTick((n) => n + 1)}
              />
            )}
            {activeSection === 'ai-models' && (
              <AdminAIModelsSection
                onMutated={() => setAuditRefreshTick((n) => n + 1)}
              />
            )}
            {activeSection === 'audit-logs' && (
              <AdminAuditLogsSection refreshSignal={auditRefreshTick} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
