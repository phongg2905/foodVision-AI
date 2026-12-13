import React from 'react';
import { Check, Star, X } from 'lucide-react';
import { Ingredient } from '../../../shared/api/types';

export interface SelectedIngredientsListProps {
  selectedIngredients: Ingredient[];
  onRemoveIngredient: (ingredientId: string) => void;
  onClearAll: () => void;
  mainIngredientIds?: string[];
  onToggleMainIngredient?: (ingredientId: string) => void;
}

export const SelectedIngredientsList: React.FC<
  SelectedIngredientsListProps
> = ({
  selectedIngredients,
  onRemoveIngredient,
  onClearAll,
  mainIngredientIds = [],
  onToggleMainIngredient,
}) => {
  const mainSet = new Set(mainIngredientIds);

  return (
    <section aria-label="Danh sách nguyên liệu đang có">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="whitespace-nowrap font-serif text-[17px] font-bold text-ink">
            Nguyên liệu trong tủ bếp
          </h2>
          <span className="inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-primary-soft px-2 text-xs font-bold text-primary-hover tabular-nums">
            {selectedIngredients.length}
          </span>
        </div>

        {selectedIngredients.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-chip px-2.5 text-[12.5px] font-semibold text-danger transition hover:bg-danger-soft"
          >
            Bỏ chọn hết
          </button>
        )}
      </div>

      {selectedIngredients.length === 0 ? (
        <p
          data-testid="selected-ingredients-empty"
          className="mt-2.5 rounded-control-sm border border-border bg-canvas px-3.5 py-3 text-[13px] text-muted"
        >
          Chưa chọn nguyên liệu nào. Hãy tìm hoặc tích nhanh nguyên liệu phía
          trên.
        </p>
      ) : (
        <>
          <ul
            data-testid="selected-ingredients-chips"
            className="mt-3 flex flex-wrap gap-2"
          >
            {selectedIngredients.map((item) => {
              const isMain = mainSet.has(item.id);
              return (
                <li
                  key={item.id}
                  data-testid={`selected-chip-${item.slug}`}
                  className={`inline-flex min-h-[42px] items-stretch overflow-hidden rounded-chip border text-[13.5px] font-medium transition ${
                    isMain
                      ? 'border-primary bg-primary-soft font-semibold text-primary-hover'
                      : 'border-olive-hover bg-olive-soft text-olive-deep'
                  }`}
                >
                  {onToggleMainIngredient ? (
                    <button
                      type="button"
                      data-testid={`toggle-main-${item.slug}`}
                      aria-label={`Ưu tiên dùng ${item.name_vi}`}
                      aria-pressed={isMain}
                      title={
                        isMain
                          ? 'Đang ưu tiên làm món chính (bấm để bỏ)'
                          : 'Bấm để ưu tiên làm món chính'
                      }
                      onClick={() => onToggleMainIngredient(item.id)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 py-1.5 pl-3 pr-2.5 transition"
                    >
                      <Star
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isMain
                            ? 'fill-primary text-primary'
                            : 'text-olive'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.name_vi}</span>
                      {isMain && (
                        <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Ưu tiên
                        </span>
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex min-h-[42px] items-center gap-1.5 py-1.5 pl-3 pr-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 stroke-[2.5] text-olive"
                        aria-hidden="true"
                      />
                      <span>{item.name_vi}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={`Xóa ${item.name_vi}`}
                    onClick={() => onRemoveIngredient(item.id)}
                    className={`inline-flex min-h-[42px] min-w-[36px] items-center justify-center border-l px-2 transition ${
                      isMain
                        ? 'border-brand-border text-primary-hover hover:bg-primary-soft-hover'
                        : 'border-olive-border text-olive-strong hover:bg-olive-soft-hover'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>

          {onToggleMainIngredient && (
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Bấm{' '}
              <Star
                className="mx-0.5 inline h-3 w-3 fill-current text-primary"
                aria-hidden="true"
              />{' '}
              để ưu tiên dùng nguyên liệu này (không bắt buộc).
            </p>
          )}
        </>
      )}
    </section>
  );
};
