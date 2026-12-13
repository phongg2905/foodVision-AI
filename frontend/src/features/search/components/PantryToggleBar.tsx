import React from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { Ingredient } from '../../../shared/api/types';

export interface PantryToggleBarProps {
  pantryItems: Ingredient[];
  excludedPantryIds: string[];
  onTogglePantryItem: (pantryId: string) => void;
  onResetPantryDefault: () => void;
  compact?: boolean;
  isLoading?: boolean;
  onClose?: () => void;
}

export const PantryToggleBar: React.FC<PantryToggleBarProps> = ({
  pantryItems,
  excludedPantryIds,
  onTogglePantryItem,
  onResetPantryDefault,
  compact = false,
  isLoading = false,
  onClose,
}) => {
  const excludedSet = new Set(excludedPantryIds);

  return (
    <section aria-label="Thanh 5 gia vị sẵn có trong bếp">
      {compact ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] leading-snug text-muted">
            Bỏ chọn nếu bếp đang hết:
          </p>
          <div className="flex items-center gap-1">
            {excludedPantryIds.length > 0 && (
              <button
                type="button"
                onClick={onResetPantryDefault}
                aria-label={`Chọn lại đủ ${pantryItems.length || 5} gia vị`}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-chip px-1.5 text-[12px] font-medium text-primary transition-colors hover:bg-primary-soft sm:min-h-[26px]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                aria-label="Đóng bảng gia vị"
                onClick={onClose}
                className="-mr-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-chip text-muted transition-colors hover:bg-warm hover:text-ink sm:h-7 sm:w-7"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-[17px] font-bold text-ink">
              Kiểm tra gia vị trong bếp
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              Đây là danh sách được tính sẵn, chưa phải gia vị bạn đã xác nhận.
              Bỏ chọn loại đang hết để gợi ý món chính xác hơn:
            </p>
          </div>

          {excludedPantryIds.length > 0 && (
            <button
              type="button"
              onClick={onResetPantryDefault}
              className="inline-flex min-h-[40px] shrink-0 items-center rounded-chip px-3 text-[13px] font-semibold text-primary transition hover:bg-primary-soft"
            >
              Chọn lại đủ 5 gia vị
            </button>
          )}
        </div>
      )}

      {pantryItems.length === 0 ? (
        <p role="status" className="mt-3 text-[13px] text-muted">
          {isLoading
            ? 'Đang tải danh sách gia vị…'
            : 'Chưa tải được danh sách gia vị.'}
        </p>
      ) : (
        <div
          role="group"
          aria-label="Danh sách 5 gia vị cơ bản"
          className={
            compact ? 'mt-2 flex flex-wrap gap-1.5' : 'mt-3 flex flex-wrap gap-2'
          }
        >
          {pantryItems.map((item) => {
            const isAvailable = !excludedSet.has(item.id);

            return (
              <label
                key={item.id}
                data-testid={`pantry-toggle-${item.slug}`}
                className={`group inline-flex cursor-pointer select-none items-center rounded-chip border transition-colors focus-within:ring-2 focus-within:ring-primary ${
                  compact
                    ? 'min-h-[44px] gap-1.5 px-2.5 py-0.5 sm:min-h-[28px] sm:px-2'
                    : 'min-h-[44px] gap-2 px-3.5 py-1.5'
                } ${
                  isAvailable
                    ? compact
                      ? 'border-olive-border bg-surface text-ink hover:border-olive-accent'
                      : 'border-olive-border bg-olive-soft text-ink hover:border-olive-accent'
                    : 'border-dashed border-border-hover bg-canvas text-muted hover:border-ink'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={() => onTogglePantryItem(item.id)}
                  className="sr-only"
                />

                {compact ? (
                  isAvailable ? (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-olive"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="inline-block h-3 w-3 shrink-0 rounded-[3px] border border-border-strong/80"
                    />
                  )
                ) : (
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] transition-colors ${
                      isAvailable
                        ? 'bg-olive text-white'
                        : 'border border-border-strong bg-transparent text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                )}

                <span
                  className={`font-medium ${
                    compact ? 'text-[12.5px] sm:text-[12px]' : 'text-[13.5px]'
                  } ${
                    isAvailable ? '' : 'line-through decoration-border-strong'
                  }`}
                >
                  {item.name_vi}
                </span>

                {!compact && (
                  <span
                    className={`text-[12px] font-semibold ${
                      isAvailable ? 'text-olive' : 'text-warning'
                    }`}
                  >
                    {isAvailable ? '· Có sẵn' : '· Đang hết'}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      )}
    </section>
  );
};
