import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { Ingredient } from '../../../../shared/api/types';

const TIME_PRESETS: ReadonlyArray<{
  value: number | null;
  label: string;
}> = [
  { value: null, label: 'Linh hoạt' },
  { value: 15, label: '15 phút' },
  { value: 30, label: '30 phút' },
  { value: 60, label: '60 phút' },
];

export interface IslandOptionsContentProps {
  pantryItems: readonly Ingredient[];
  pantryStatus: 'loading' | 'ready' | 'error';
  onRetryPantry?: () => void;
  excludedPantryIds: readonly string[];
  onTogglePantryItem: (pantryId: string) => void;
  onResetPantryDefault: () => void;
  desiredMinutes: number | null;
  onDesiredMinutesChange: (minutes: number | null) => void;
}

export const IslandOptionsContent: React.FC<IslandOptionsContentProps> = ({
  pantryItems,
  pantryStatus,
  onRetryPantry,
  excludedPantryIds,
  onTogglePantryItem,
  onResetPantryDefault,
  desiredMinutes,
  onDesiredMinutesChange,
}) => {
  const excludedSet = new Set(excludedPantryIds);

  return (
    <div className="fv-island-view space-y-5">
      <section aria-label="Thời gian nấu mong muốn" className="space-y-2.5">
        <h3 className="font-serif text-[17px] font-bold text-[#24211D]">
          Thời gian nấu
        </h3>

        <div
          role="group"
          aria-label="Chọn thời gian nấu mong muốn"
          className="flex flex-wrap items-center gap-2"
        >
          {TIME_PRESETS.map((preset) => {
            const isActive = desiredMinutes === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                data-testid={`desired-time-preset-${preset.value ?? 'flexible'}`}
                aria-pressed={isActive}
                onClick={() => onDesiredMinutesChange(preset.value)}
                className={`inline-flex min-h-[42px] items-center justify-center rounded-full border px-4 text-[13.5px] font-semibold tabular-nums transition-colors ${
                  isActive
                    ? 'border-[#B54A20] bg-[#B54A20] text-white shadow-sm'
                    : 'border-[#E2D3C2] bg-white text-[#24211D] hover:border-[#B54A20] hover:bg-[#FFF6EE] hover:text-[#943A17]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-label="Thanh gia vị sẵn có trong bếp"
        className="space-y-2.5 border-t border-[#EAE0D5] pt-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-[17px] font-bold text-[#24211D]">
              Gia vị sẵn có trong bếp
            </h3>
            <p className="mt-0.5 text-[13px] text-[#665B50]">
              Bỏ chọn nếu bếp đang hết.
            </p>
          </div>

          {pantryItems.length > 0 && excludedPantryIds.length > 0 && (
            <button
              type="button"
              onClick={onResetPantryDefault}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[#F9EDE6] px-3 text-[12.5px] font-semibold text-[#B54A20] transition-colors hover:bg-[#F2DDD0]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chọn lại đủ {pantryItems.length} gia vị</span>
            </button>
          )}
        </div>

        {pantryStatus === 'error' && (
          <div role="alert" className="text-sm text-warning">
            Không tải được gia vị.{' '}
            {onRetryPantry && <button type="button" className="min-h-[44px] font-semibold underline" onClick={onRetryPantry}>Thử lại</button>}
          </div>
        )}
        {pantryStatus === 'loading' && <p role="status" className="text-sm text-muted">Đang tải danh sách gia vị…</p>}
        {pantryStatus === 'ready' && !pantryItems.length && <p role="status" className="text-sm text-muted">Chưa có gia vị trong danh mục.</p>}
        {pantryItems.length > 0 && (
          <div
            role="group"
            aria-label="Danh sách gia vị cơ bản"
            className="flex flex-wrap gap-2"
          >
            {pantryItems.map((item) => {
              const isAvailable = !excludedSet.has(item.id);
              return (
                <label
                  key={item.id}
                  data-testid={`pantry-toggle-${item.slug}`}
                  className={`inline-flex min-h-[42px] cursor-pointer select-none items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13.5px] transition-colors focus-within:ring-2 focus-within:ring-[#B54A20] ${
                    isAvailable
                      ? 'border-[#C5D4B3] bg-[#EEF3E8] font-medium text-[#2F3B1E] hover:border-[#8FA373]'
                      : 'border-dashed border-[#D3C4B4] bg-white font-normal text-[#7A6E62] hover:border-[#B3A18E]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={() => onTogglePantryItem(item.id)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                      isAvailable
                        ? 'bg-[#55663B] text-white'
                        : 'border border-[#C2B3A3] bg-transparent text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span className={isAvailable ? '' : 'line-through'}>
                    {item.name_vi}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
