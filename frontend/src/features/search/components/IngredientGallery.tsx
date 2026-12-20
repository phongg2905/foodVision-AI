import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, SlidersHorizontal } from 'lucide-react';
import type { Ingredient, IngredientCategory } from '../../../shared/api/types';
import { searchMainIngredients } from '../../../shared/api/ingredientsApi';
import { matchesIngredientQuery } from '../../../shared/utils/vietnamese';
import { sortCatalogIngredientsForGallery } from '../utils/ingredientSprites';
import { KitchenSearchHeader, type KitchenActions } from './KitchenSearchHeader';
import { IngredientPicture } from './IngredientPicture';

export type GalleryCategoryFilter =
  | 'all'
  | Exclude<IngredientCategory, 'pantry'>;

const CATEGORY_TABS: ReadonlyArray<{
  key: GalleryCategoryFilter;
  label: string;
}> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'vegetable', label: 'Rau củ' },
  { key: 'protein', label: 'Thịt & trứng' },
  { key: 'seafood', label: 'Hải sản' },
  { key: 'spice', label: 'Gia vị' },
  { key: 'other', label: 'Khác' },
];

export interface IngredientGalleryProps extends KitchenActions {
  catalogIngredients: readonly Ingredient[];
  pantryIngredients?: readonly Ingredient[];
  catalogMainTotal?: number;
  selectedIngredients: readonly Ingredient[];
  desiredMinutes: number | null;
  hasActiveCookOptions: boolean;
  onToggleIngredient: (
    ingredient: Ingredient,
    sourceRect: DOMRect | null
  ) => void;
  onOpenCookOptions: () => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
}

export const IngredientGallery: React.FC<IngredientGalleryProps> = ({
  catalogIngredients,
  pantryIngredients = [],
  catalogMainTotal = 0,
  selectedIngredients,
  desiredMinutes,
  hasActiveCookOptions,
  onToggleIngredient,
  onOpenCookOptions,
  searchInputRef,
  onOpenCamera,
  onOpenStarterCombos,
  onSelectStarter,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] =
    useState<GalleryCategoryFilter>('all');
  const [remoteMatches, setRemoteMatches] = useState<Ingredient[] | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);

  const selectedIdSet = useMemo(
    () => new Set(selectedIngredients.map((item) => item.id)),
    [selectedIngredients]
  );

  // If the backend catalog has more items than loaded locally, augment local search via API.
  const hasPartialCatalog =
    catalogMainTotal > 0 && catalogIngredients.length < catalogMainTotal;

  useEffect(() => {
    const trimmed = query.trim();
    if (!hasPartialCatalog || trimmed.length === 0) {
      setRemoteMatches(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchMainIngredients(trimmed, 50, 0, controller.signal)
        .then((res) => {
          if (cancelled || controller.signal.aborted) return;
          setRemoteMatches(
            res.items.filter(
              (item) => item.category !== 'pantry' && item.is_active
            )
          );
        })
        .catch(() => {
          if (!cancelled) setRemoteMatches(null);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, hasPartialCatalog]);

  const mergedCatalog = useMemo(() => {
    const byId = new Map<string, Ingredient>();
    for (const item of catalogIngredients) {
      if (item.category !== 'pantry' && item.is_active) {
        byId.set(item.id, item);
      }
    }
    if (remoteMatches) {
      for (const item of remoteMatches) {
        if (item.category !== 'pantry' && item.is_active) {
          byId.set(item.id, item);
        }
      }
    }
    // Keep selected ingredients visible even if outside first catalog page
    for (const item of selectedIngredients) {
      if (item.category !== 'pantry' && item.is_active && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
    return sortCatalogIngredientsForGallery(Array.from(byId.values()));
  }, [catalogIngredients, remoteMatches, selectedIngredients]);

  const filteredIngredients = useMemo(() => {
    const trimmed = query.trim();
    const remoteIdSet = remoteMatches
      ? new Set(remoteMatches.map((item) => item.id))
      : null;

    return mergedCatalog.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }

      if (!trimmed) return true;
      return (
        matchesIngredientQuery(item, trimmed) ||
        Boolean(remoteIdSet?.has(item.id))
      );
    });
  }, [mergedCatalog, activeCategory, query, remoteMatches]);

  const handleCategoryClick = (
    catKey: GalleryCategoryFilter,
    buttonEl: HTMLButtonElement
  ) => {
    setActiveCategory(catKey);
    const container = tabsRef.current;
    if (container && container.scrollWidth > container.clientWidth) {
      container.scrollLeft =
        buttonEl.offsetLeft -
        container.clientWidth / 2 +
        buttonEl.offsetWidth / 2;
    }
  };

  const matchedPantryHint = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return null;
    return (
      pantryIngredients.find((item) => matchesIngredientQuery(item, trimmed)) ??
      null
    );
  }, [pantryIngredients, query]);

  const handleResetFilters = () => {
    setActiveCategory('all');
    setQuery('');
  };

  return (
    <section aria-labelledby="kitchen-gallery-heading" data-testid="ingredient-gallery">
      <KitchenSearchHeader
        query={query}
        onQueryChange={setQuery}
        searchInputRef={searchInputRef}
        onOpenCamera={onOpenCamera}
        onOpenStarterCombos={onOpenStarterCombos}
        onSelectStarter={onSelectStarter}
      />
      <div className="flex items-center justify-between gap-2">
        <h2
          id="kitchen-gallery-heading"
          className="font-serif text-[23px] font-bold tracking-tight text-ink sm:text-[29px]"
        >
          Chọn nguyên liệu
        </h2>
        <div>
          <button
            type="button"
            data-testid="kitchen-options-btn"
            aria-label={
              desiredMinutes
                ? `Tùy chọn nấu ăn (${desiredMinutes} phút)`
                : 'Tùy chọn nấu ăn'
            }
            onClick={onOpenCookOptions}
            className={`relative inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-full border bg-surface px-0 text-[14px] font-medium transition-colors sm:px-4 ${
              hasActiveCookOptions
                ? 'border-primary bg-primary-soft/70 text-primary-hover'
                : 'border-border text-ink hover:border-primary hover:bg-[#FFFAF6] hover:text-primary'
            }`}
          >
            <SlidersHorizontal className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline whitespace-nowrap">
              {desiredMinutes ? `${desiredMinutes} phút` : 'Tùy chọn nấu'}
            </span>
            {hasActiveCookOptions && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary sm:static sm:h-2 sm:w-2"
              />
            )}
          </button>
        </div>
      </div>

      <div
        ref={tabsRef}
        role="group"
        aria-label="Lọc nguyên liệu theo danh mục"
        data-testid="ingredient-category-tabs"
        className="fv-kitchen-tabs-scroll my-3.5 flex items-center gap-2 overflow-x-auto py-0.5 sm:my-[18px] sm:gap-2.5"
      >
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              data-testid={`ingredient-cat-${tab.key}`}
              aria-pressed={isActive}
              onClick={(event) =>
                handleCategoryClick(tab.key, event.currentTarget)
              }
              className={`inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors sm:min-h-[42px] sm:px-[18px] sm:text-[14px] ${
                isActive
                  ? 'border-[#342B23] bg-[#342B23] text-white'
                  : 'border-border bg-surface text-ink hover:border-primary hover:text-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filteredIngredients.length > 0 ? (
        <div
          data-testid="ingredient-cards-grid"
          className="fv-ingredient-grid"
        >
          {filteredIngredients.map((item) => {
            const isSelected = selectedIdSet.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`ingredient-card-${item.slug}`}
                aria-pressed={isSelected}
                onClick={(event) =>
                  onToggleIngredient(
                    item,
                    event.currentTarget.getBoundingClientRect()
                  )
                }
                className={`fv-ingredient-card group relative flex min-w-0 flex-col items-center justify-start gap-1.5 rounded-[15px] border px-1 pb-3 pt-[18px] text-center transition-[border-color,background-color,box-shadow] duration-150 active:scale-[0.98] sm:rounded-[19px] sm:px-1.5 sm:pb-[17px] sm:pt-[13px] ${
                  isSelected
                    ? 'border-primary bg-peach-soft shadow-[inset_0_0_0_1px_var(--fv-primary)]'
                    : 'border-border bg-surface shadow-[0_2px_4px_rgba(65,39,17,0.025)] hover:border-[#CC8A65] hover:shadow-[0_6px_17px_rgba(105,38,9,0.06)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-[6px] top-[6px] grid h-[25px] w-[25px] place-items-center rounded-full transition-colors sm:right-[9px] sm:top-[10px] sm:h-[31px] sm:w-[31px] ${
                    isSelected
                      ? 'bg-primary text-white'
                      : 'bg-[#FCF0E7] text-primary'
                  }`}
                >
                  {isSelected ? (
                    <Check
                      className="h-4 w-4 stroke-[2.4] sm:h-[18px] sm:w-[18px]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus
                      className="h-4 w-4 stroke-[2.2] sm:h-[18px] sm:w-[18px]"
                      aria-hidden="true"
                    />
                  )}
                </span>

                <IngredientPicture
                  ingredient={item}
                  className="w-[70%] max-w-[119px] transition-transform duration-200 group-hover:-translate-y-[3px] group-hover:-rotate-2"
                />

                <span className="w-full px-0.5 text-[12.5px] font-semibold leading-[1.35] text-ink [overflow-wrap:anywhere] sm:text-[15px]">
                  {item.name_vi}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div
          data-testid="ingredient-gallery-empty"
          className="rounded-[20px] border border-border bg-surface px-5 py-8 text-center shadow-card"
        >
          {matchedPantryHint ? (
            <div
              data-testid="ingredient-search-pantry-hint"
              className="mx-auto max-w-md space-y-3"
            >
              <p className="text-[14px] text-ink">
                <strong>{matchedPantryHint.name_vi}</strong> thuộc nhóm{' '}
                <strong>Gia vị cơ bản</strong> sẵn có trong bếp (không tính vào
                nguyên liệu chính).
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onOpenCookOptions}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[11px] bg-primary px-4 text-[14px] font-semibold text-white transition-colors hover:bg-primary-hover"
                >
                  Mở mục Gia vị cơ bản
                </button>
                <button
                  type="button"
                  data-testid="ingredient-gallery-reset-btn"
                  onClick={handleResetFilters}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[11px] border border-border bg-surface px-4 text-[14px] font-semibold text-ink transition-colors hover:border-primary hover:bg-[#FFFAF6] hover:text-primary"
                >
                  Xem tất cả
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-[14px] text-muted">
                Không có nguyên liệu phù hợp.
              </p>
              <button
                type="button"
                data-testid="ingredient-gallery-reset-btn"
                onClick={handleResetFilters}
                className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-[11px] border border-border bg-surface px-4 text-[14px] font-semibold text-ink transition-colors hover:border-primary hover:bg-[#FFFAF6] hover:text-primary"
              >
                Xem tất cả
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
};
