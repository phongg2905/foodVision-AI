import React from 'react';
import { Camera, Heart, UserRound } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { AppLink } from '../ui';
import { buildSpaceUrl } from '../utils/appRoutes';

export type PersonalTabKey = 'favorites' | 'history' | 'preferences';

export interface PersonalSpaceLayoutProps {
  activeSpace: PersonalTabKey;
  title: string;
  description: string;
  favoritesCount?: number;
  onNavigateSpace?: (space: PersonalTabKey) => void;
  onBackHome?: () => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const PersonalSpaceLayout: React.FC<PersonalSpaceLayoutProps> = ({
  activeSpace,
  title,
  description,
  favoritesCount,
  onNavigateSpace,
  headerAction,
  children,
}) => {
  const { user } = useAuth();

  const navTabs: Array<{
    key: PersonalTabKey;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      key: 'favorites',
      label: 'Món ăn yêu thích',
      mobileLabel: 'Yêu thích',
      icon: <Heart className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />,
      badge: favoritesCount && favoritesCount > 0 ? favoritesCount : undefined,
    },
    {
      key: 'history',
      label: 'Lịch sử quét ảnh',
      mobileLabel: 'Lịch sử',
      icon: <Camera className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />,
    },
    {
      key: 'preferences',
      label: 'Hồ sơ & Vị giác',
      mobileLabel: 'Hồ sơ',
      icon: <UserRound className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-4 py-1 sm:space-y-5">
      {/* Header gọn gàng, không lặp điều hướng Trang chủ hay pill tài khoản đã có trên thanh đầu trang */}
      <div className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-serif text-[24px] font-bold leading-tight text-ink sm:text-[30px]">
              {title}
            </h1>
            <p className="mt-1 max-w-[64ch] text-[13.5px] leading-relaxed text-muted tabular-nums sm:text-[14px]">
              {description}
            </p>
            {user && activeSpace === 'preferences' && (
              <p className="mt-1.5 text-[12.5px] text-muted">
                Tài khoản:{' '}
                <strong
                  data-testid="preferences-user-name"
                  className="font-semibold text-ink"
                >
                  {user.displayName}
                </strong>
                {user.email ? ` · ${user.email}` : ''}
              </p>
            )}
          </div>

          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>

        {onNavigateSpace && (
          <nav
            aria-label="Điều hướng không gian cá nhân"
            className="mt-3.5 flex items-center gap-1 rounded-control border border-border bg-canvas p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:gap-1.5"
          >
            {navTabs.map((tab) => {
              const isCurrent = tab.key === activeSpace;
              return (
                <AppLink
                  key={tab.key}
                  href={buildSpaceUrl(tab.key)}
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={tab.label}
                  onNavigate={() => onNavigateSpace(tab.key)}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[9px] px-2 py-1.5 text-[12.5px] font-semibold transition sm:min-h-[40px] sm:flex-initial sm:gap-1.5 sm:px-3.5 sm:text-[13.5px] ${
                    isCurrent
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted hover:bg-warm hover:text-ink'
                  }`}
                >
                  <span className="hidden sm:inline-flex">{tab.icon}</span>
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[12px] font-bold tabular-nums ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : 'bg-warm text-primary-hover'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </AppLink>
              );
            })}
          </nav>
        )}
      </div>

      {children}
    </div>
  );
};
