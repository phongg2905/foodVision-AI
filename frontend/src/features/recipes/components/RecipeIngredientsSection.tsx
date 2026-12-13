import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { RecipeIngredientView } from '../../../shared/api/types';
import { renderIngredientQuantity } from './recipeDetailUtils';

export interface RecipeIngredientsSectionProps {
  mainIngredients: RecipeIngredientView[];
  pantryIngredients: RecipeIngredientView[];
  matchedIdSet: Set<string>;
  missingIdSet: Set<string>;
  checkedPrepIds: Set<string>;
  baseServings: number;
  currentServings: number;
  onTogglePrepItem: (prepKey: string) => void;
}

export const RecipeIngredientsSection: React.FC<
  RecipeIngredientsSectionProps
> = ({
  mainIngredients,
  pantryIngredients,
  matchedIdSet,
  missingIdSet,
  checkedPrepIds,
  baseServings,
  currentServings,
  onTogglePrepItem,
}) => (
  <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
    <section
      id="recipe-ingredients"
      aria-label="Nguyên liệu chính và phụ"
      data-testid="recipe-main-ingredients"
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-7"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <h2 className="font-serif text-[22px] font-bold text-ink">
          Nguyên liệu ({mainIngredients.length})
        </h2>
        <span className="text-[12.5px] font-medium tabular-nums text-muted">
          Cho {currentServings} người · Kiểm tra kỹ định lượng trước khi nấu
        </span>
      </div>

      {mainIngredients.length === 0 ? (
        <p className="py-3 text-[14px] text-muted">
          Chưa cập nhật danh sách nguyên liệu.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {mainIngredients.map((item) => {
            const isMatched = matchedIdSet.has(item.ingredient_id);
            const isMissing = missingIdSet.has(item.ingredient_id);
            const prepKey = `main-${item.ingredient_id}-${item.sort_order}`;
            const isPrepped = checkedPrepIds.has(prepKey);

            return (
              <li
                key={prepKey}
                className="flex flex-wrap flex-wrap items-center justify-between gap-2 py-1"
              >
                <label className="flex min-h-[44px] flex-1 cursor-pointer flex-wrap items-center gap-2.5 py-1.5 select-none">
                  <input
                    type="checkbox"
                    checked={isPrepped}
                    onChange={() => onTogglePrepItem(prepKey)}
                    aria-label={`Đã chuẩn bị ${item.name_vi}`}
                    className="h-5 w-5 shrink-0 rounded border-border-strong accent-olive"
                  />
                  <span
                    className={`text-[15px] font-semibold ${
                      isPrepped ? 'text-muted line-through' : 'text-ink'
                    }`}
                  >
                    {item.name_vi}
                  </span>

                  {!item.is_required && (
                    <span className="rounded-[6px] bg-canvas px-2 py-0.5 text-[12px] font-medium text-muted ring-1 ring-border">
                      Tùy chọn
                    </span>
                  )}

                  {isMatched && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-olive-soft px-2 py-0.5 text-[12px] font-semibold text-olive-strong">
                      <CheckCircle2
                        className="h-3 w-3 text-olive"
                        aria-hidden="true"
                      />
                      <span>Đã có</span>
                    </span>
                  )}

                  {isMissing && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-warning-soft px-2 py-0.5 text-[12px] font-semibold text-warning">
                      <AlertCircle
                        className="h-3 w-3 text-warning"
                        aria-hidden="true"
                      />
                      <span>Cần bổ sung</span>
                    </span>
                  )}
                </label>

                <span
                  data-testid={`ingredient-qty-${item.ingredient_id}`}
                  className="text-[14.5px] font-medium text-ink tabular-nums"
                >
                  {renderIngredientQuantity(
                    item,
                    baseServings,
                    currentServings
                  )}
                </span>
                {item.scaling_hint_vi && (
                  <p data-testid={'spice-scaling-hint-' + item.ingredient_id} className="basis-full text-xs text-muted">{item.scaling_hint_vi}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>

    <section
      aria-label="Gia vị cần chuẩn bị"
      data-testid="recipe-pantry-ingredients"
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-5"
    >
      <div className="mb-3 border-b border-border pb-3">
        <h2 className="font-serif text-[22px] font-bold text-ink">
          Gia vị cần chuẩn bị ({pantryIngredients.length})
        </h2>
      </div>

      {pantryIngredients.length === 0 ? (
        <p className="py-3 text-[14px] text-muted">
          Không yêu cầu gia vị cơ bản.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {pantryIngredients.map((item) => {
            const isMissing = missingIdSet.has(item.ingredient_id);
            const prepKey = `pantry-${item.ingredient_id}-${item.sort_order}`;
            const isPrepped = checkedPrepIds.has(prepKey);

            return (
              <li
                key={prepKey}
                className="flex flex-wrap items-center justify-between gap-2 py-1"
              >
                <label className="flex min-h-[44px] flex-1 cursor-pointer items-center gap-2.5 py-1.5 select-none">
                  <input
                    type="checkbox"
                    checked={isPrepped}
                    onChange={() => onTogglePrepItem(prepKey)}
                    aria-label={`Đã chuẩn bị ${item.name_vi}`}
                    className="h-5 w-5 shrink-0 rounded border-border-strong accent-olive"
                  />
                  <span
                    className={`text-[15px] font-semibold ${
                      isPrepped ? 'text-muted line-through' : 'text-ink'
                    }`}
                  >
                    {item.name_vi}
                  </span>
                  {isMissing && (
                    <span className="rounded-[6px] bg-warning-soft px-2 py-0.5 text-[12px] font-semibold text-warning">
                      Đang hết
                    </span>
                  )}
                </label>

                <span
                  data-testid={`ingredient-qty-${item.ingredient_id}`}
                  className="text-[14.5px] font-medium text-ink tabular-nums"
                >
                  {renderIngredientQuantity(
                    item,
                    baseServings,
                    currentServings
                  )}
                </span>
                {item.scaling_hint_vi && (
                  <p data-testid={'spice-scaling-hint-' + item.ingredient_id} className="basis-full text-xs text-muted">{item.scaling_hint_vi}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  </div>
);
