import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Ingredient } from '../../../shared/api/types';
import type { KitchenUndoEntry } from '../../../shared/utils/useKitchenDraft';
import { useManagedDialog } from '../../../shared/utils/useManagedDialog';
import {
  formatBasketSubtitle,
  KitchenResultsSummaryMeta,
} from '../utils/kitchenBasketHelpers';
import { IngredientPicture } from './IngredientPicture';
import { IslandBasketContent } from './island/IslandBasketContent';
import { IslandOptionsContent } from './island/IslandOptionsContent';
import { IslandStartersContent } from './island/IslandStartersContent';

export type DynamicIslandView =
  | 'compact'
  | 'expanded-basket'
  | 'expanded-options'
  | 'expanded-starters'
  | 'expanded-clear-confirm';

export interface IslandLivePulse {
  version: number;
  message: string;
  highlightIngredient?: Ingredient;
}

export interface DynamicBasketIslandProps {
  dockRef: React.RefObject<HTMLDivElement | null>;
  view: DynamicIslandView;
  canReturnToBasket: boolean;
  onChangeView: (next: DynamicIslandView, fromBasket?: boolean) => void;
  selectedIngredients: readonly Ingredient[];
  mainIngredientIds: readonly string[];
  pantryItems: readonly Ingredient[];
  pantryStatus: 'loading' | 'ready' | 'error';
  onRetryPantry?: () => void;
  excludedPantryIds: readonly string[];
  desiredMinutes: number | null;
  allergicCount: number;
  currentDraftKey: string;
  resultsMeta: KitchenResultsSummaryMeta | null;
  showResults: boolean;
  livePulse: IslandLivePulse | null;
  onDismissLivePulse: () => void;
  undoEntry: KitchenUndoEntry | null;
  undoVersion: number;
  onUndo: () => void;
  onDismissUndo: () => void;
  onToggleMain: (ingredientId: string) => void;
  onRemoveIngredient: (ingredientId: string) => void;
  onConfirmClearAll: () => void;
  onTogglePantryItem: (pantryId: string) => void;
  onResetPantryDefault: () => void;
  onDesiredMinutesChange: (minutes: number | null) => void;
  onSelectStarterCombo: (slugs: string[], sourceRect: DOMRect | null) => void;
  onOpenCamera: () => void;
  onOpenPreferences?: () => void;
  onFindRecipes: () => void;
  onBackToSelection: () => void;
}

const EXPANDED_TEST_IDS: Record<
  Exclude<DynamicIslandView, 'compact'>,
  string
> = {
  'expanded-basket': 'basket-sheet',
  'expanded-options': 'cook-options-sheet',
  'expanded-starters': 'starter-combos-sheet',
  'expanded-clear-confirm': 'basket-clear-confirm-sheet',
};

export const DynamicBasketIsland: React.FC<DynamicBasketIslandProps> = ({
  dockRef,
  view,
  canReturnToBasket,
  onChangeView,
  selectedIngredients,
  mainIngredientIds,
  pantryItems,
  pantryStatus,
  onRetryPantry,
  excludedPantryIds,
  desiredMinutes,
  allergicCount,
  currentDraftKey,
  resultsMeta,
  showResults,
  livePulse,
  onDismissLivePulse,
  undoEntry,
  undoVersion,
  onUndo,
  onDismissUndo,
  onToggleMain,
  onRemoveIngredient,
  onConfirmClearAll,
  onTogglePantryItem,
  onResetPantryDefault,
  onDesiredMinutesChange,
  onSelectStarterCombo,
  onOpenCamera,
  onOpenPreferences,
  onFindRecipes,
  onBackToSelection,
}) => {
  const headingId = useId();
  const isExpanded = view !== 'compact';
  const collapseToCompact = () => onChangeView('compact', false);
  const dialogRef = useManagedDialog(isExpanded, collapseToCompact);
  const previousView = useRef(view);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // A panel switch removes its trigger while the same dialog remains open.
    if (previousView.current !== 'compact' && isExpanded) {
      titleRef.current?.focus({ preventScroll: true });
    }
    previousView.current = view;
  }, [view, isExpanded]);
  const dragStartYRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const count = selectedIngredients.length;
  const recentItems = selectedIngredients.slice(-3);
  const overflowCount = Math.max(0, count - 3);
  const subtitle = formatBasketSubtitle(count, currentDraftKey, resultsMeta);
  const isSearchingLive = Boolean(
    resultsMeta &&
      resultsMeta.draftKey === currentDraftKey &&
      resultsMeta.isLoading
  );
  const totalPantryCount = pantryItems.length;
  const availablePantryCount = Math.max(
    0,
    pantryItems.filter((item) => !excludedPantryIds.includes(item.id)).length
  );

  const showUndoStrip = !isExpanded && Boolean(undoEntry);
  const showLivePulseStrip = !isExpanded && !showUndoStrip && Boolean(livePulse);
  const hasCompactActivity = showUndoStrip || showLivePulseStrip;

  const compactStateName = showUndoStrip
    ? 'undo-pill'
    : showLivePulseStrip
      ? 'live-pulse'
      : isSearchingLive
        ? 'loading-live'
        : count === 0
          ? 'compact-empty'
          : 'compact-active';

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startY = touchStartYRef.current;
    touchStartYRef.current = null;
    const endY = event.changedTouches[0]?.clientY;
    if (startY !== null && endY !== undefined && startY - endY > 38) {
      onChangeView('expanded-basket', false);
    }
  };

  const handleDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = event.clientY;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events in jsdom
    }
  };

  const handleDragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const startY = dragStartYRef.current;
    dragStartYRef.current = null;
    if (startY !== null && event.clientY - startY > 45) {
      collapseToCompact();
    }
  };

  const expandedTitle =
    view === 'expanded-basket'
      ? `Giỏ bếp của bạn (${count})`
      : view === 'expanded-options'
        ? 'Tùy chọn nấu ăn'
        : view === 'expanded-starters'
          ? 'Thử giỏ nguyên liệu mẫu'
          : 'Xóa toàn bộ nguyên liệu?';

  const showBackArrow =
    view === 'expanded-clear-confirm' ||
    ((view === 'expanded-options' || view === 'expanded-starters') &&
      canReturnToBasket);

  const expandedPanel =
    isExpanded && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            data-testid={EXPANDED_TEST_IDS[view]}
            data-island-state={view}
            className="fv-island-backdrop"
          >
            <div className="fv-island-expanded fv-island-surface flex flex-col overflow-hidden">
              <div
                aria-hidden="true"
                onPointerDown={handleDragStart}
                onPointerUp={handleDragEnd}
                className="grid h-7 shrink-0 cursor-grab touch-none place-items-center active:cursor-grabbing"
              >
                <span className="h-[5px] w-11 rounded-full bg-[#D8C5B2]" />
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-3 sm:px-[21px] sm:pb-3.5">
                <div className="flex min-w-0 items-center gap-2">
                  {showBackArrow && (
                    <button
                      type="button"
                      data-testid="island-back-btn"
                      onClick={() => onChangeView('expanded-basket', false)}
                      aria-label="Quay lại giỏ"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#665B50] transition-colors hover:bg-[#EFE2D2] hover:text-[#24211D]"
                    >
                      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                  <h2
                    ref={titleRef}
                    tabIndex={-1}
                    id={headingId}
                    className="font-serif text-lg font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[22px]"
                  >
                    {expandedTitle}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={collapseToCompact}
                  aria-label="Đóng"
                  data-testid={`${EXPANDED_TEST_IDS[view]}-close`}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#665B50] transition-colors hover:bg-[#EFE2D2] hover:text-[#24211D]"
                >
                  <ChevronDown className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div key={view} className="fv-island-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-[21px]">
                {view === 'expanded-basket' && (
                  <IslandBasketContent
                    selectedIngredients={selectedIngredients}
                    mainIngredientIds={mainIngredientIds}
                    pantryStatus={pantryStatus}
                    availablePantryCount={availablePantryCount}
                    totalPantryCount={totalPantryCount}
                    desiredMinutes={desiredMinutes}
                    allergicCount={allergicCount}
                    currentDraftKey={currentDraftKey}
                    resultsMeta={resultsMeta}
                    undoEntry={undoEntry}
                    onUndo={onUndo}
                    onToggleMain={onToggleMain}
                    onRemoveIngredient={onRemoveIngredient}
                    onRequestClearConfirm={() =>
                      onChangeView('expanded-clear-confirm', true)
                    }
                    onOpenCamera={onOpenCamera}
                    onOpenOptions={() => onChangeView('expanded-options', true)}
                    onOpenPreferences={
                      onOpenPreferences
                        ? () => {
                            collapseToCompact();
                            onOpenPreferences();
                          }
                        : undefined
                    }
                  />
                )}

                {view === 'expanded-options' && (
                  <IslandOptionsContent
                    pantryItems={pantryItems}
                    pantryStatus={pantryStatus}
                    onRetryPantry={onRetryPantry}
                    excludedPantryIds={excludedPantryIds}
                    onTogglePantryItem={onTogglePantryItem}
                    onResetPantryDefault={onResetPantryDefault}
                    desiredMinutes={desiredMinutes}
                    onDesiredMinutesChange={onDesiredMinutesChange}
                  />
                )}

                {view === 'expanded-starters' && (
                  <IslandStartersContent
                    onSelectCombo={onSelectStarterCombo}
                  />
                )}

                {view === 'expanded-clear-confirm' && (
                  <div className="fv-island-view py-1">
                    <p className="text-[14px] leading-relaxed text-[#5C5147]">
                      Gia vị sẵn có, thời gian nấu và hồ sơ sở thích của bạn vẫn
                      được giữ nguyên. Bạn có thể bấm Hoàn tác ngay trên thanh
                      đảo trong vòng 5 giây sau khi xóa.
                    </p>
                  </div>
                )}
              </div>

              <footer className="flex shrink-0 items-center gap-2.5 border-t border-[#E6D6C5] bg-[#F6ECE0] px-4 py-3.5 sm:px-[21px]">
                {view === 'expanded-basket' && (
                  <>
                    {showResults && (
                      <button
                        type="button"
                        data-testid="basket-sheet-choose-more"
                        onClick={onBackToSelection}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D8C4B0] bg-white px-4 text-[14px] font-semibold text-[#24211D] transition-colors hover:border-[#B54A20] hover:bg-[#FFF6EE] hover:text-[#943A17]"
                      >
                        Chọn thêm
                      </button>
                    )}
                    {count > 0 ? (
                      <button
                        type="button"
                        data-testid="basket-sheet-find-recipes"
                        onClick={onFindRecipes}
                        className="fv-floating-basket-cta inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full px-4 text-[14px] font-bold transition-colors"
                      >
                        Tìm món
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="basket-sheet-starters"
                        onClick={() => onChangeView('expanded-starters', true)}
                        className="fv-floating-basket-cta inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full px-4 text-[14px] font-bold transition-colors"
                      >
                        Thử giỏ mẫu
                      </button>
                    )}
                  </>
                )}

                {view === 'expanded-options' && (
                  <>
                    {canReturnToBasket && (
                      <button
                        type="button"
                        onClick={() => onChangeView('expanded-basket', false)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D8C4B0] bg-white px-4 text-[14px] font-semibold text-[#24211D] transition-colors hover:border-[#B54A20] hover:bg-[#FFF6EE] hover:text-[#943A17]"
                      >
                        Quay lại giỏ
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="cook-options-done-btn"
                      onClick={collapseToCompact}
                      className="fv-floating-basket-cta inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full px-4 text-[14px] font-bold transition-colors"
                    >
                      Xong
                    </button>
                  </>
                )}

                {view === 'expanded-starters' && (
                  <button
                    type="button"
                    onClick={
                      canReturnToBasket
                        ? () => onChangeView('expanded-basket', false)
                        : collapseToCompact
                    }
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D8C4B0] bg-white px-4 text-[14px] font-semibold text-[#24211D] transition-colors hover:border-[#B54A20] hover:bg-[#FFF6EE] hover:text-[#943A17]"
                  >
                    {canReturnToBasket ? 'Quay lại giỏ' : 'Chọn thủ công'}
                  </button>
                )}

                {view === 'expanded-clear-confirm' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onChangeView('expanded-basket', false)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D8C4B0] bg-white px-4 text-[14px] font-semibold text-[#24211D] transition-colors hover:border-[#B54A20] hover:bg-[#FFF6EE] hover:text-[#943A17]"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      data-testid="confirm-clear-basket-btn"
                      onClick={onConfirmClearAll}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#923422] px-4 text-[14px] font-bold text-white transition-colors hover:bg-[#7A2A1B]"
                    >
                      Xóa tất cả
                    </button>
                  </>
                )}
              </footer>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div
        ref={dockRef as React.RefObject<HTMLDivElement>}
        role="region"
        aria-label="Giỏ bếp động"
        aria-hidden={isExpanded || undefined}
        data-testid="floating-basket-dock"
        data-empty={count === 0 ? 'true' : 'false'}
        data-has-activity={hasCompactActivity ? 'true' : 'false'}
        data-island-state={isExpanded ? view : compactStateName}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`fv-floating-basket fv-island-surface overflow-hidden ${
          hasCompactActivity ? 'rounded-[26px]' : 'rounded-full'
        } ${isExpanded ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      >
        {/* Dynamic Island Live Activity Strip: Undo 5s countdown OR Live Added Pulse */}
        {showUndoStrip && undoEntry && (
          <div
            key={`undo-${undoVersion}`}
            role="status"
            aria-live="polite"
            data-testid="island-undo-banner"
            className="fv-island-activity relative flex items-center gap-2 border-b border-[#E5BFA9]/70 bg-[#F9EBDC] px-4 py-2 text-[13px] text-[#24211D] sm:px-5"
          >
            <RotateCcw
              className="h-4 w-4 shrink-0 text-[#B54A20]"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate font-semibold">
              {undoEntry.label}
            </span>
            <button
              type="button"
              data-testid="island-undo-btn"
              onClick={onUndo}
              className="fv-floating-basket-cta inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 text-[12.5px] font-bold transition-colors"
            >
              Hoàn tác
            </button>
            <button
              type="button"
              aria-label="Đóng thông báo hoàn tác"
              onClick={onDismissUndo}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7A6350] transition-colors hover:bg-[#ECD8C4] hover:text-[#24211D]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              aria-hidden="true"
              className="fv-island-countdown-bar pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-full bg-[#B54A20]"
            />
          </div>
        )}

        {showLivePulseStrip && livePulse && (
          <div
            key={`pulse-${livePulse.version}`}
            role="status"
            aria-live="polite"
            data-testid="island-live-pulse"
            className="fv-island-activity flex items-center gap-2 border-b border-[#E6D4C2] bg-[#F5E7D7] px-4 py-2 text-[13px] text-[#24211D] sm:px-5"
          >
            {livePulse.highlightIngredient ? (
              <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-full border border-[#E5D4C3] bg-white">
                <IngredientPicture
                  ingredient={livePulse.highlightIngredient}
                  className="w-[82%]"
                />
              </span>
            ) : (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#55663B]"
                aria-hidden="true"
              />
            )}
            <span className="min-w-0 flex-1 truncate font-semibold text-[#3A291C]">
              {livePulse.message}
            </span>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={onDismissLivePulse}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#7A6350] transition-colors hover:bg-[#E7D3BF] hover:text-[#24211D]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Core Capsule Dock Row */}
        <div className="flex items-center justify-between gap-2 py-2 pl-3.5 pr-2 sm:gap-2.5 sm:py-3 sm:pl-[23px] sm:pr-[13px]">
          <button
            type="button"
            data-testid="floating-basket-open-btn"
            aria-label={`Mở giỏ bếp, ${count} nguyên liệu`}
            aria-describedby={`${headingId}-summary`}
            aria-expanded={isExpanded}
            onClick={() => onChangeView('expanded-basket', false)}
            className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left transition-colors sm:gap-3"
          >
            <span
              aria-hidden="true"
              className="hidden shrink-0 items-center pl-[9px] min-[381px]:flex"
            >
              {count === 0 ? (
                <span className="fv-floating-basket-thumb grid h-9 w-9 place-items-center rounded-full sm:h-11 sm:w-11">
                  <IngredientPicture variant="basket" className="w-[78%]" />
                </span>
              ) : (
                <>
                  {recentItems.map((item, idx) => (
                    <span
                      key={item.id}
                      className={`fv-floating-basket-thumb fv-island-thumb-pop -ml-2.5 grid h-9 w-9 place-items-center rounded-full sm:h-11 sm:w-11 ${
                        idx === 0 && recentItems.length === 3
                          ? 'hidden sm:grid'
                          : 'grid'
                      }`}
                    >
                      <IngredientPicture
                        ingredient={item}
                        className="w-[78%]"
                      />
                    </span>
                  ))}
                  {overflowCount > 0 && (
                    <span className="fv-floating-basket-count -ml-2.5 hidden h-11 w-11 place-items-center rounded-full text-[13px] font-bold tabular-nums sm:grid">
                      +{overflowCount}
                    </span>
                  )}
                </>
              )}
            </span>

            <span className="min-w-0 flex-1">
              <strong
                key={`count-${count}`}
                className="fv-island-count-roll block truncate text-[13.5px] font-bold leading-tight tabular-nums text-[#24211D] transition-colors group-hover:text-[#943A17] sm:text-[16px]"
              >
                {count > 0 ? `${count} nguyên liệu` : 'Giỏ bếp của bạn'}
              </strong>
              <small className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] font-normal text-[#665B50] sm:text-[13px]">
                {isSearchingLive && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#B54A20]"
                  />
                )}
                <span id={`${headingId}-summary`} className="truncate" aria-live="polite">{subtitle}</span>
              </small>
            </span>

            <ChevronUp
              className="ml-auto mr-0.5 hidden h-5 w-5 shrink-0 text-[#8B6F56] transition-colors group-hover:text-[#B54A20] min-[381px]:block sm:mr-2"
              aria-hidden="true"
            />
          </button>

            {count === 0 ? (
              <button
                type="button"
                data-testid="floating-basket-scan-cta"
                onClick={onOpenCamera}
                className="fv-floating-basket-cta inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 py-2.5 text-[13px] font-semibold transition-colors active:scale-[0.98] sm:px-[22px] sm:py-3.5 sm:text-[14px]"
              >
                Quét ảnh
              </button>
            ) : showResults ? (
              <button
                type="button"
                data-testid="floating-basket-pick-more-cta"
                onClick={onBackToSelection}
                className="fv-floating-basket-cta inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 py-2.5 text-[13px] font-semibold transition-colors active:scale-[0.98] sm:px-[22px] sm:py-3.5 sm:text-[14px]"
              >
                Chọn thêm
              </button>
            ) : (
              <button
                type="button"
                data-testid="kitchen-find-recipes"
                onClick={onFindRecipes}
                className="fv-floating-basket-cta inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 py-2.5 text-[13.5px] font-semibold transition-colors active:scale-[0.98] sm:px-[22px] sm:py-3.5 sm:text-[14px]"
              >
                Tìm món
              </button>
            )}
          </div>
        </div>

      {expandedPanel}
    </>
  );
};
