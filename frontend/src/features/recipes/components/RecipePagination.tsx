import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface RecipePaginationProps {
  total: number;
  limit: number;
  offset: number;
  isLoading?: boolean;
  onOffsetChange: (newOffset: number) => void;
}

export const RecipePagination: React.FC<RecipePaginationProps> = ({
  total,
  limit,
  offset,
  isLoading = false,
  onOffsetChange,
}) => {
  if (total <= limit) {
    return null;
  }

  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.ceil(total / limit);
  const canGoPrev = offset > 0 && !isLoading;
  const canGoNext = offset + limit < total && !isLoading;

  const visiblePages = new Set([1, totalPages, currentPage]);
  for (
    let page = Math.max(1, currentPage - 1);
    page <= Math.min(totalPages, currentPage + 1);
    page++
  ) {
    visiblePages.add(page);
  }
  const pageNumbers: Array<number | string> = [];
  [...visiblePages]
    .sort((a, b) => a - b)
    .forEach((page, index, pages) => {
      if (index > 0 && page - pages[index - 1] > 1) {
        pageNumbers.push(`gap-${page}`);
      }
      pageNumbers.push(page);
    });

  return (
    <div className="mt-6 flex justify-center border-t border-border pt-5">
      <nav
        aria-label="Phân trang danh sách công thức"
        aria-busy={isLoading || undefined}
        className={`inline-flex flex-wrap items-center justify-center gap-1.5 rounded-panel border border-border bg-surface px-2.5 py-2 shadow-sm transition-opacity sm:gap-2.5 sm:px-3 ${
          isLoading ? 'opacity-65' : ''
        }`}
      >
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => onOffsetChange(Math.max(0, offset - limit))}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-control-sm px-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-canvas hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[40px] sm:min-w-0 sm:px-3"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Trang trước</span>
        </button>

        <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
          {pageNumbers.map((page) => {
            if (typeof page === 'string') {
              return (
                <span key={page} aria-hidden="true" className="px-1 text-muted">
                  …
                </span>
              );
            }
            const isCurrent = page === currentPage;
            return (
              <button
                key={page}
                type="button"
                disabled={isLoading}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Trang ${page}`}
                onClick={() => {
                  if (!isCurrent) onOffsetChange((page - 1) * limit);
                }}
                className={`inline-flex h-11 min-w-[44px] items-center justify-center rounded-control-sm px-2 text-[13.5px] font-semibold tabular-nums transition disabled:cursor-default sm:h-10 sm:min-w-[40px] ${
                  isCurrent
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-canvas text-ink hover:bg-warm disabled:opacity-50'
                }`}
              >
                {page}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => onOffsetChange(offset + limit)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-control-sm px-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-canvas hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[40px] sm:min-w-0 sm:px-3"
        >
          <span className="sr-only sm:not-sr-only">Trang sau</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
};
