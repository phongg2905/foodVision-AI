import React from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

export interface AdminHeaderStatusProps {
  isWriting?: boolean;
  isLoading?: boolean;
}

/**
 * Nhãn trạng thái tải/lưu đặt gọn cùng hàng tiêu đề để không đẩy bố cục (CLS = 0).
 */
export const AdminHeaderStatus: React.FC<AdminHeaderStatusProps> = ({
  isWriting = false,
  isLoading = false,
}) => {
  if (!isWriting && !isLoading) return null;

  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full border border-cms-divider-strong bg-cms-subtle px-2.5 py-0.5 text-[12px] font-medium text-cms-muted"
    >
      <span
        className="h-2 w-2 rounded-full bg-cms-primary motion-safe:animate-pulse"
        aria-hidden="true"
      />
      <span>
        {isWriting
          ? 'Đang lưu thay đổi…'
          : 'Đang cập nhật dữ liệu…'}
      </span>
    </span>
  );
};

export interface AdminLoadErrorBarProps {
  hasStaleData: boolean;
  disabled: boolean;
  onRetry: () => void;
}

/**
 * Dải khôi phục khi tải dữ liệu CMS thất bại — dùng 100% token CMS ấm.
 */
export const AdminLoadErrorBar: React.FC<AdminLoadErrorBarProps> = ({
  hasStaleData,
  disabled,
  onRetry,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-control-sm border border-cms-border-strong bg-cms-surface px-4 py-3 text-[13px] text-cms-body">
    <p>
      {hasStaleData
        ? 'Đang hiển thị dữ liệu tải thành công trước đó; các điều kiện mới chưa được cập nhật.'
        : 'Không thể kết nối hoặc tải mới dữ liệu quản trị từ máy chủ.'}
    </p>
    <button
      type="button"
      disabled={disabled}
      onClick={onRetry}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm border border-cms-control-border bg-cms-input px-3.5 text-[13px] font-semibold text-cms-ink transition hover:border-cms-ink disabled:opacity-50 sm:min-h-[36px]"
    >
      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Thử tải lại dữ liệu</span>
    </button>
  </div>
);

export interface AdminPaginationBarProps {
  total: number;
  limit: number;
  offset: number;
  disabled?: boolean;
  onPageChange: (nextOffset: number) => void;
  testIdPrefix?: string;
}

/**
 * Thanh phân trang thống nhất cho các bảng CMS khi tổng bản ghi vượt quá 1 trang.
 */
export const AdminPaginationBar: React.FC<AdminPaginationBarProps> = ({
  total,
  limit,
  offset,
  disabled = false,
  onPageChange,
  testIdPrefix = 'admin-pagination',
}) => {
  if (total <= limit && offset === 0) return null;

  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);
  const hasPrev = offset > 0;
  const hasNext = offset + limit < total;
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div
      data-testid={`${testIdPrefix}-bar`}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-cms-divider bg-cms-subtle px-4 py-3 text-[12.5px] text-cms-body tabular-nums"
    >
      <span>
        Hiển thị <strong className="font-semibold text-cms-ink">{from}–{to}</strong> /{' '}
        <strong className="font-semibold text-cms-ink">{total}</strong> bản ghi
        <span className="ml-2 text-cms-muted">
          (Trang {currentPage}/{totalPages})
        </span>
      </span>

      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid={`${testIdPrefix}-prev`}
          disabled={disabled || !hasPrev}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-cms-input-border bg-cms-input px-3 text-[12.5px] font-semibold text-cms-ink transition hover:border-cms-ink disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[34px]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Trang trước</span>
        </button>
        <button
          type="button"
          data-testid={`${testIdPrefix}-next`}
          disabled={disabled || !hasNext}
          onClick={() => onPageChange(offset + limit)}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-cms-input-border bg-cms-input px-3 text-[12.5px] font-semibold text-cms-ink transition hover:border-cms-ink disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[34px]"
        >
          <span>Trang sau</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
