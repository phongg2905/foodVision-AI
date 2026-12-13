import React from 'react';
import { CuisineCode, MaxDurationFilter } from '../../../shared/api/types';
import { SelectInput } from '../../../shared/ui';
import { CUISINE_PILLS } from '../../../shared/utils/cuisineLabels';

export interface RecommendationFilterBarProps {
  cuisineCodes: CuisineCode[];
  onCuisineCodesChange: (codes: CuisineCode[]) => void;
  maxTotalMinutes: MaxDurationFilter;
  onMaxTotalMinutesChange: (minutes: MaxDurationFilter) => void;
  includeMissing: boolean;
  onIncludeMissingChange: (include: boolean) => void;
  diversify: boolean;
  onDiversifyChange: (diversify: boolean) => void;
  onResetFilters: () => void;
  totalCount: number;
  readyCount: number;
  missingCount: number;
}

export const RecommendationFilterBar: React.FC<
  RecommendationFilterBarProps
> = ({
  cuisineCodes,
  onCuisineCodesChange,
  maxTotalMinutes,
  onMaxTotalMinutesChange,
  includeMissing,
  onIncludeMissingChange,
  diversify,
  onDiversifyChange,
  onResetFilters,
  totalCount,
  readyCount,
  missingCount,
}) => {
  const hasActiveFilter =
    cuisineCodes.length > 0 ||
    maxTotalMinutes !== null ||
    !includeMissing ||
    diversify;

  const toggleCuisine = (code: CuisineCode) => {
    if (cuisineCodes.includes(code)) {
      onCuisineCodesChange(cuisineCodes.filter((c) => c !== code));
    } else {
      onCuisineCodesChange([...cuisineCodes, code]);
    }
  };

  return (
    <section
      aria-label="Bộ lọc danh sách gợi ý món ăn"
      className="border-b border-border pb-3.5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="filter-cuisine-all"
            aria-pressed={cuisineCodes.length === 0}
            onClick={() => onCuisineCodesChange([])}
            className={`inline-flex min-h-[38px] items-center rounded-chip border px-3.5 py-1 text-[13px] font-semibold transition ${
              cuisineCodes.length === 0
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-ink hover:bg-warm'
            }`}
          >
            Tất cả ẩm thực
          </button>

          {CUISINE_PILLS.map((pill) => {
            const isActive = cuisineCodes.includes(pill.code);
            return (
              <button
                key={pill.code}
                type="button"
                data-testid={`filter-cuisine-${pill.code}`}
                aria-pressed={isActive}
                onClick={() => toggleCuisine(pill.code)}
                className={`inline-flex min-h-[38px] items-center rounded-chip border px-3.5 py-1 text-[13px] font-semibold transition ${
                  isActive
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-surface text-ink hover:bg-warm'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SelectInput
            label="Thời gian nấu tối đa"
            srOnlyLabel
            aria-label="Thời gian nấu tối đa"
            data-testid="filter-max-minutes"
            value={maxTotalMinutes ?? ''}
            onChange={(e) =>
              onMaxTotalMinutesChange(
                e.target.value
                  ? (Number(e.target.value) as MaxDurationFilter)
                  : null
              )
            }
            className="!min-h-[38px] cursor-pointer rounded-chip py-1 pl-3 pr-8 text-[13px] font-medium"
          >
            <option value="">Thời gian tối đa: Không giới hạn</option>
            <option value="15">Giới hạn: ≤ 15 phút</option>
            <option value="30">Giới hạn: ≤ 30 phút</option>
            <option value="60">Giới hạn: ≤ 60 phút</option>
          </SelectInput>

          <label
            data-testid="toggle-only-ready"
            className={`inline-flex min-h-[38px] cursor-pointer items-center rounded-chip border px-3.5 py-1 text-[13px] font-semibold transition select-none ${
              !includeMissing
                ? 'border-olive bg-olive-soft text-olive-strong'
                : 'border-border-strong bg-surface text-ink hover:bg-warm'
            }`}
          >
            <input
              type="checkbox"
              aria-label="Chỉ hiện món đủ loại nguyên liệu"
              checked={!includeMissing}
              onChange={(e) => onIncludeMissingChange(!e.target.checked)}
              className="sr-only"
            />
            <span>Chỉ món đủ nguyên liệu</span>
          </label>

          <label
            data-testid="toggle-mmr-diversify"
            className={`inline-flex min-h-[38px] cursor-pointer items-center rounded-chip border px-3.5 py-1 text-[13px] font-semibold transition select-none ${
              diversify
                ? 'border-primary bg-primary text-white'
                : 'border-border-strong bg-surface text-ink hover:bg-warm'
            }`}
          >
            <input
              type="checkbox"
              aria-label="Đa dạng hóa thực đơn (MMR)"
              checked={diversify}
              onChange={(e) => onDiversifyChange(e.target.checked)}
              className="sr-only"
            />
            <span>Đổi vị đa dạng</span>
          </label>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
        <p>
          Tìm thấy{' '}
          <strong className="font-bold text-ink tabular-nums">
            {totalCount}
          </strong>{' '}
          món ({readyCount} đủ loại nguyên liệu · {missingCount} cần chuẩn bị
          thêm)
        </p>

        {hasActiveFilter && (
          <button
            type="button"
            data-testid="reset-recommend-filters"
            onClick={onResetFilters}
            className="font-semibold text-primary hover:underline"
          >
            Đặt lại bộ lọc
          </button>
        )}
      </div>
    </section>
  );
};
