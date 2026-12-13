import React from 'react';
import { Clock, LayoutGrid, List, RotateCcw, X } from 'lucide-react';
import { RecipeSearchBox } from '../../../shared/components/RecipeSearchBox';
import { CuisineCode, MaxDurationFilter } from '../../../shared/api/types';
import { Button } from '../../../shared/ui';
import { CUISINE_LABELS } from '../../../shared/utils/cuisineLabels';

export interface RecipeFilterBarProps {
  searchQuery: string;
  appliedQuery?: string;
  onSearchQueryChange: (value: string) => void;
  selectedCuisine: CuisineCode | null;
  onCuisineChange: (value: CuisineCode | null) => void;
  selectedMaxMinutes: MaxDurationFilter;
  onMaxMinutesChange: (value: MaxDurationFilter) => void;
  onResetFilters: () => void;
  totalCount: number;
  pageSize?: number;
  currentPage?: number;
  visibleCount?: number;
  isLoading?: boolean;
  standalonePage?: boolean;
  searchResetKey?: number;
  viewMode?: 'editorial' | 'compact';
  onViewModeChange?: (mode: 'editorial' | 'compact') => void;
}

const CUISINE_QUICK_OPTIONS: ReadonlyArray<{
  value: CuisineCode | null;
  label: string;
}> = [
  { value: null, label: 'Tất cả' },
  { value: 'VN', label: CUISINE_LABELS.VN },
  { value: 'EU', label: CUISINE_LABELS.EU },
  { value: 'US', label: CUISINE_LABELS.US },
];

const DURATION_QUICK_OPTIONS: ReadonlyArray<{
  value: MaxDurationFilter;
  label: string;
}> = [
  { value: null, label: 'Mọi mốc' },
  { value: 15, label: '≤ 15 phút' },
  { value: 30, label: '≤ 30 phút' },
  { value: 60, label: '≤ 60 phút' },
];

export const RecipeFilterBar: React.FC<RecipeFilterBarProps> = ({
  searchQuery,
  appliedQuery,
  onSearchQueryChange,
  selectedCuisine,
  onCuisineChange,
  selectedMaxMinutes,
  onMaxMinutesChange,
  onResetFilters,
  totalCount,
  pageSize = 12,
  currentPage = 1,
  visibleCount,
  isLoading = false,
  standalonePage = false,
  searchResetKey = 0,
  viewMode = 'editorial',
  onViewModeChange,
}) => {
  const activeQuery = (appliedQuery ?? searchQuery).trim();
  const hasActiveFilter =
    activeQuery.length > 0 ||
    selectedCuisine !== null ||
    selectedMaxMinutes !== null;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = totalCount > 0 ? (safePage - 1) * pageSize + 1 : 0;
  const endIndex =
    totalCount > 0
      ? Math.min(
          totalCount,
          visibleCount !== undefined && visibleCount > 0
            ? startIndex + visibleCount - 1
            : safePage * pageSize
        )
      : 0;

  return (
    <section
      id="special-recipes"
      aria-label="Bộ lọc tra cứu công thức"
      className={
        standalonePage
          ? 'scroll-mt-6 space-y-3'
          : 'scroll-mt-6 space-y-3 border-t border-border pt-6'
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pt-0.5">
        {standalonePage ? (
          <h1 className="font-serif text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[30px]">
            Kho Công Thức
          </h1>
        ) : (
          <h2 className="font-serif text-[24px] font-bold leading-tight text-ink sm:text-[28px]">
            Khám phá công thức
          </h2>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <p role="status" className="text-[13.5px] text-muted tabular-nums">
            {isLoading && totalCount === 0 ? (
              <span>Đang tải danh sách công thức…</span>
            ) : totalCount === 0 ? (
              <span>0 công thức phù hợp</span>
            ) : totalPages > 1 ? (
              <>
                Hiển thị{' '}
                <strong className="font-semibold text-ink">
                  {startIndex}–{endIndex}
                </strong>{' '}
                / <strong className="font-semibold text-ink">{totalCount}</strong>{' '}
                công thức · Trang {safePage}/{totalPages}
              </>
            ) : (
              <>
                Hiển thị{' '}
                <strong className="font-semibold text-ink">{totalCount}</strong>{' '}
                công thức
              </>
            )}
          </p>

          {onViewModeChange && (
            <div
              role="group"
              aria-label="Chế độ hiển thị danh sách"
              className="inline-flex items-center rounded-chip border border-border bg-surface p-0.5"
            >
              <button
                type="button"
                data-testid="catalog-view-editorial"
                aria-pressed={viewMode === 'editorial'}
                onClick={() => onViewModeChange('editorial')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] font-semibold transition sm:min-h-[32px] ${
                  viewMode === 'editorial'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lưới ảnh</span>
              </button>
              <button
                type="button"
                data-testid="catalog-view-compact"
                aria-pressed={viewMode === 'compact'}
                onClick={() => onViewModeChange('compact')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] font-semibold transition sm:min-h-[32px] ${
                  viewMode === 'compact'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gọn</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface p-3 shadow-card sm:p-4">
        <RecipeSearchBox
          value={searchQuery}
          onSubmit={onSearchQueryChange}
          resetKey={searchResetKey}
          enableSlashShortcut={standalonePage}
          placeholder="Tìm tên món ăn…"
        />

        <div className="mt-2.5 flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
            <div
              role="group"
              aria-label="Chọn nền ẩm thực"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="hidden text-[12.5px] font-medium text-muted lg:inline">
                Ẩm thực:
              </span>
              {CUISINE_QUICK_OPTIONS.map((opt) => {
                const isActive = selectedCuisine === opt.value;
                return (
                  <button
                    key={opt.value ?? 'ALL'}
                    type="button"
                    data-testid={`cuisine-filter-${opt.value ?? 'all'}`}
                    aria-pressed={isActive}
                    onClick={() =>
                      onCuisineChange(
                        isActive && opt.value !== null ? null : opt.value
                      )
                    }
                    className={`inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-chip border px-3 text-[13px] font-medium transition sm:min-h-[36px] ${
                      isActive
                        ? 'border-primary bg-primary text-white shadow-sm'
                        : 'border-border bg-canvas text-ink hover:border-primary/50 hover:bg-warm/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-border lg:inline-block"
            />

            <div
              role="group"
              aria-label="Chọn thời gian nấu tối đa"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="hidden items-center gap-1 text-[12.5px] font-medium text-muted lg:inline-flex">
                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Thời gian:</span>
              </span>
              {DURATION_QUICK_OPTIONS.map((opt) => {
                const isActive = selectedMaxMinutes === opt.value;
                return (
                  <button
                    key={opt.value ?? 'ALL_TIME'}
                    type="button"
                    data-testid={`duration-filter-${opt.value ?? 'all'}`}
                    aria-pressed={isActive}
                    onClick={() =>
                      onMaxMinutesChange(
                        isActive && opt.value !== null ? null : opt.value
                      )
                    }
                    className={`inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-chip border px-3 text-[13px] font-medium tabular-nums transition sm:min-h-[36px] ${
                      isActive
                        ? 'border-primary bg-primary text-white shadow-sm'
                        : 'border-border bg-canvas text-ink hover:border-primary/50 hover:bg-warm/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {hasActiveFilter && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5 lg:pt-0">
              {activeQuery && (
                <button
                  type="button"
                  className="fv-filter-chip min-h-[44px] sm:min-h-[34px]"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Bỏ từ khóa tìm kiếm"
                >
                  <span>“{activeQuery}”</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onResetFilters}
                className="min-h-[44px] rounded-chip text-primary hover:bg-primary-soft hover:text-primary-hover sm:min-h-[34px]"
              >
                Xóa bộ lọc
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
