import React, { useMemo, useState } from 'react';
import {
  Camera,
  ChevronRight,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import type { Ingredient } from '../../../../shared/api/types';
import type { KitchenUndoEntry } from '../../../../shared/utils/useKitchenDraft';
import { matchesIngredientQuery } from '../../../../shared/utils/vietnamese';
import {
  formatBasketSubtitle,
  KitchenResultsSummaryMeta,
} from '../../utils/kitchenBasketHelpers';
import { IngredientPicture } from '../IngredientPicture';
import { VirtualBasket } from '../VirtualBasket';

export interface IslandBasketContentProps {
  selectedIngredients: readonly Ingredient[];
  mainIngredientIds: readonly string[];
  pantryStatus: 'loading' | 'ready' | 'error';
  availablePantryCount: number;
  totalPantryCount: number;
  desiredMinutes: number | null;
  allergicCount: number;
  currentDraftKey: string;
  resultsMeta: KitchenResultsSummaryMeta | null;
  undoEntry: KitchenUndoEntry | null;
  onUndo: () => void;
  onToggleMain: (ingredientId: string) => void;
  onRemoveIngredient: (ingredientId: string) => void;
  onRequestClearConfirm: () => void;
  onOpenCamera: () => void;
  onOpenOptions: () => void;
  onOpenPreferences?: () => void;
}

export const IslandBasketContent: React.FC<IslandBasketContentProps> = ({
  selectedIngredients,
  mainIngredientIds,
  pantryStatus,
  availablePantryCount,
  totalPantryCount,
  desiredMinutes,
  allergicCount,
  currentDraftKey,
  resultsMeta,
  undoEntry,
  onUndo,
  onToggleMain,
  onRemoveIngredient,
  onRequestClearConfirm,
  onOpenCamera,
  onOpenOptions,
  onOpenPreferences,
}) => {
  const [basketQuery, setBasketQuery] = useState('');
  const count = selectedIngredients.length;

  const mainIdSet = useMemo(
    () => new Set(mainIngredientIds),
    [mainIngredientIds]
  );

  const visibleIngredients = useMemo(() => {
    const trimmed = basketQuery.trim();
    if (!trimmed) return selectedIngredients;
    return selectedIngredients.filter((item) =>
      matchesIngredientQuery(item, trimmed)
    );
  }, [selectedIngredients, basketQuery]);

  const timeSummary = desiredMinutes
    ? `Khoảng ${desiredMinutes} phút`
    : 'Thời gian linh hoạt';

  const statusHeadline =
    count === 0
      ? 'Giỏ đang trống'
      : resultsMeta &&
          resultsMeta.draftKey === currentDraftKey &&
          !resultsMeta.isLoading &&
          !resultsMeta.hasError
        ? formatBasketSubtitle(count, currentDraftKey, resultsMeta)
        : `Đang có ${count} loại nguyên liệu`;

  return (
    <div className="fv-island-view space-y-3.5">
      {/* Warm linen tray blends the 3-layer wicker basket sprite natively via multiply */}
      <div className="flex items-center gap-3 rounded-[18px] border border-[#EAD8C5] bg-[#F7ECDF]/90 p-3.5 text-[#24211D]">
        <VirtualBasket selectedIngredients={selectedIngredients} />
        <div className="min-w-0">
          <p className="font-semibold text-[#24211D]">{statusHeadline}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-[#665B50]">
            {count > 0
              ? 'Gắn sao để ưu tiên nguyên liệu chính.'
              : 'Chọn nguyên liệu hoặc thử quét ảnh.'}
          </p>
        </div>
      </div>

      {undoEntry && (
        <div
          role="status"
          data-testid="basket-sheet-undo-banner"
          className="flex items-center justify-between gap-2 rounded-[13px] border border-[#C5D4B3] bg-[#EEF3E8] px-3.5 py-2.5 text-[13.5px] text-[#2F3B1E]"
        >
          <span className="min-w-0 flex-1 font-medium">{undoEntry.label}</span>
          <button
            type="button"
            data-testid="basket-sheet-undo-btn"
            onClick={onUndo}
            className="fv-floating-basket-cta inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-semibold transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hoàn tác</span>
          </button>
        </div>
      )}

      {count > 6 && (
        <div className="flex h-11 items-center gap-2 rounded-full border border-[#DECBB8] bg-white px-3.5 focus-within:border-[#B54A20]">
          <Search
            className="h-4 w-4 shrink-0 text-[#7A6A5B]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Tìm trong giỏ bếp"
            placeholder="Tìm trong giỏ…"
            value={basketQuery}
            onChange={(event) => setBasketQuery(event.target.value)}
            data-testid="basket-sheet-search"
            className="fv-recipe-search-input w-full min-w-0 bg-transparent text-[14px] text-[#24211D] placeholder:text-[#8E7F70] focus:outline-none"
          />
          {basketQuery.length > 0 && (
            <button
              type="button"
              aria-label="Xóa tìm kiếm trong giỏ"
              onClick={() => setBasketQuery('')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#7A6A5B] hover:bg-[#F3E7DA] hover:text-[#24211D]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {count > 0 && (
        <div
          role="region"
          aria-label="Nguyên liệu đã chọn"
          className="divide-y divide-[#EAE0D5]"
        >
          {visibleIngredients.length > 0 ? (
            <ul className="divide-y divide-[#EAE0D5]">
              {visibleIngredients.map((item) => {
                const isMain = mainIdSet.has(item.id);
                return (
                  <li
                    key={item.id}
                    data-testid={`selected-chip-${item.slug}`}
                    className="flex min-h-[54px] items-center gap-3 py-2"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-[#EAE0D5] bg-white">
                      <IngredientPicture ingredient={item} className="w-[78%]" />
                    </span>
                    <span className="min-w-0 flex-1 font-semibold text-[#24211D]">
                      {item.name_vi}
                    </span>
                    <button
                      type="button"
                      data-testid={`toggle-main-${item.slug}`}
                      title={`Ưu tiên dùng ${item.name_vi}`}
                      aria-label={`Ưu tiên dùng ${item.name_vi}`}
                      aria-pressed={isMain}
                      onClick={() => onToggleMain(item.id)}
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#F3E7DA] ${
                        isMain ? 'text-[#C88414]' : 'text-[#A09182]'
                      }`}
                    >
                      <Star
                        className={`h-[19px] w-[19px] ${
                          isMain ? 'fill-[#E3A020] text-[#C88414]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa ${item.name_vi}`}
                      onClick={() => onRemoveIngredient(item.id)}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#7A6A5B] transition-colors hover:bg-[#F3E7DA] hover:text-[#24211D]"
                    >
                      <X className="h-[19px] w-[19px]" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-4 text-center text-[13.5px] text-[#665B50]">
              Không có nguyên liệu khớp trong giỏ.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D5] pt-3">
        <button
          type="button"
          data-testid="basket-sheet-scan-more"
          onClick={onOpenCamera}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#F9EDE6] px-3.5 text-[13.5px] font-semibold text-[#B54A20] transition-colors hover:bg-[#F2DDD0]"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          <span>Quét thêm ảnh</span>
        </button>

        {count > 0 && (
          <button
            type="button"
            data-testid="basket-sheet-clear-all"
            onClick={onRequestClearConfirm}
            className="inline-flex min-h-[42px] items-center rounded-full px-2.5 text-[13px] font-medium text-[#665B50] transition-colors hover:bg-[#FDF1EE] hover:text-[#923422]"
          >
            Xóa cả giỏ
          </button>
        )}
      </div>

      <div className="grid gap-2 border-t border-[#EAE0D5] pt-3">
        <button
          type="button"
          data-testid="basket-open-options"
          onClick={onOpenOptions}
          className="flex min-h-[52px] w-full items-center gap-3 rounded-[13px] border border-[#E5D7C8] bg-white px-3.5 py-2 text-left transition-colors hover:border-[#B54A20]/55 hover:bg-[#FFF9F2]"
        >
          <SlidersHorizontal
            className="h-[18px] w-[18px] shrink-0 text-[#B54A20]"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-[#24211D]">
              Tùy chọn nấu ăn
            </span>
            <span className="block truncate text-[12.5px] text-[#665B50]">
              {pantryStatus === 'loading' ? 'Đang tải gia vị…'
                : pantryStatus === 'error' ? 'Không tải được gia vị'
                : totalPantryCount ? `Gia vị có sẵn (${availablePantryCount}/${totalPantryCount})`
                : 'Chưa có gia vị'} ·{' '}
              {timeSummary}
            </span>
          </span>
          <ChevronRight
            className="h-4 w-4 shrink-0 text-[#8B7A69]"
            aria-hidden="true"
          />
        </button>

        {onOpenPreferences && (
          <button
            type="button"
            data-testid="basket-open-preferences"
            onClick={onOpenPreferences}
            className="flex min-h-[46px] w-full items-center gap-2.5 rounded-[13px] border border-[#E5D7C8] bg-white px-3.5 text-left text-[14px] font-semibold text-[#24211D] transition-colors hover:border-[#B54A20]/55 hover:bg-[#FFF9F2]"
          >
            <ShieldCheck
              className={`h-[18px] w-[18px] shrink-0 ${
                allergicCount > 0 ? 'text-[#55663B]' : 'text-[#B54A20]'
              }`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              {allergicCount > 0
                ? `Đang tránh ${allergicCount} loại dị ứng`
                : 'Thực phẩm cần tránh & khẩu vị'}
            </span>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-[#8B7A69]"
              aria-hidden="true"
            />
          </button>
        )}
      </div>
    </div>
  );
};
