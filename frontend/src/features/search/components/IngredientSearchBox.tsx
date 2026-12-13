import React, { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Ingredient } from '../../../shared/api/types';
import { searchMainIngredients } from '../../../shared/api/ingredientsApi';
import {
  getMatchedAliasHint,
  matchesIngredientQuery,
} from '../../../shared/utils/vietnamese';

export interface IngredientSearchBoxProps {
  selectedIngredients: Ingredient[];
  onAddIngredient: (ingredient: Ingredient) => void;
  onSearchingChange?: (isSearching: boolean) => void;
  onQueryChange?: (query: string) => void;
  onDropdownOpenChange?: (isOpen: boolean) => void;
  pantryIngredients?: Ingredient[];
  onOpenPantry?: () => void;
}

export const IngredientSearchBox: React.FC<IngredientSearchBoxProps> = ({
  selectedIngredients,
  onAddIngredient,
  onSearchingChange,
  onQueryChange,
  onDropdownOpenChange,
  pantryIngredients = [],
  onOpenPantry,
}) => {
  const instanceId = useId();
  const listId = `ingredient-list-${instanceId}`;
  const optionId = (id: string) => `ingredient-option-${instanceId}-${id}`;
  const optionRefs = useRef(new Map<string, HTMLButtonElement>());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Ingredient[]>([]);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const selectedIdSet = new Set(selectedIngredients.map((item) => item.id));
  const isSearching = query.trim().length > 0;
  const showDropdown = isSearching && isOpen;

  useEffect(() => {
    onSearchingChange?.(isSearching);
    onQueryChange?.(query);
  }, [isSearching, query, onSearchingChange, onQueryChange]);

  useEffect(() => {
    onDropdownOpenChange?.(showDropdown);
  }, [showDropdown, onDropdownOpenChange]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    const controller = new AbortController();

    setSuggestions([]);
    setActiveIndex(-1);
    setSearchError(null);
    if (!query.trim()) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const timer = window.setTimeout(() => {
      searchMainIngredients(query, 20, 0, controller.signal)
        .then((res) => {
          if (!isCancelled) setSuggestions(res.items.filter((item) => item.is_active && item.category !== 'pantry'));
        })
        .catch(() => {
          if (!isCancelled) {
            setSearchError(
              'Chưa kết nối được để tìm nguyên liệu. Bạn có thể thử lại.'
            );
          }
        })
        .finally(() => {
          if (!isCancelled) setIsLoading(false);
        });
    }, 200);

    return () => {
      isCancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, retryTick]);

  useEffect(() => {
    if (!showDropdown || activeIndex < 0) return;
    const selected = suggestions[activeIndex];
    if (selected) optionRefs.current.get(selected.id)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, showDropdown, suggestions]);

  const handleSelectSuggestion = (ingredient: Ingredient) => {
    if (!ingredient.is_active || ingredient.category === 'pantry') return;
    if (selectedIdSet.has(ingredient.id)) {
      setDuplicateNotice(
        `Nguyên liệu "${ingredient.name_vi}" đã có trong danh sách đã chọn.`
      );
      return;
    }
    setDuplicateNotice(null);
    onAddIngredient(ingredient);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(min-width: 1024px)').matches
    ) {
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (showDropdown) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (!showDropdown || suggestions.length === 0) {
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      const target = suggestions[activeIndex];
      if (target) {
        handleSelectSuggestion(target);
      }
    }
  };

  const activeDescendantId =
    showDropdown && activeIndex >= 0 && suggestions[activeIndex]
      ? optionId(suggestions[activeIndex].id)
      : undefined;

  return (
    <div
      ref={containerRef}
      aria-label="Tìm kiếm và chọn nguyên liệu chính"
      className="relative w-full"
    >
      <div className="fv-search-control flex min-h-[48px] items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3.5 py-2 transition">
        <Search
          className="h-4 w-4 shrink-0 text-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listId}
          aria-activedescendant={activeDescendantId}
          value={query}
          onFocus={() => {
            if (isSearching) setIsOpen(true);
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            setQuery(nextVal);
            setIsOpen(nextVal.trim().length > 0);
            setDuplicateNotice(null);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Tìm nguyên liệu (đậu hũ, trứng…)"
          aria-label="Nhập nguyên liệu đang có"
          className="fv-search-input min-h-[44px] w-full border-0 bg-transparent p-0 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-0 sm:min-h-[32px]"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
              setDuplicateNotice(null);
              setActiveIndex(-1);
            }}
            aria-label="Xóa từ khóa tìm kiếm"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-chip text-muted transition hover:bg-warm hover:text-ink sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {duplicateNotice && (
        <p
          role="status"
          data-testid="duplicate-ingredient-notice"
          className="mt-2 rounded-chip border border-warning-border bg-warning-soft px-3 py-1.5 text-[12.5px] font-medium text-warning"
        >
          {duplicateNotice}
        </p>
      )}

      {showDropdown && (
        <div
          data-testid="ingredient-search-dropdown"
          className="absolute left-0 right-0 z-dropdown mt-1.5 rounded-panel border border-border bg-surface p-2 shadow-popover"
        >
          {isLoading ? (
            <p role="status" className="px-3 py-4 text-[14px] text-muted">
              Đang tìm nguyên liệu…
            </p>
          ) : searchError ? (
            <div role="alert" className="px-3 py-2 text-[14px] text-danger">
              <p>{searchError}</p>
              <button
                type="button"
                onClick={() => setRetryTick((n) => n + 1)}
                className="mt-1 min-h-[40px] font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          ) : suggestions.length === 0 ? (
            (() => {
              const matchedPantry = pantryIngredients.find((item) =>
                matchesIngredientQuery(item, query)
              );
              if (matchedPantry) {
                return (
                  <div
                    data-testid="ingredient-search-pantry-hint"
                    className="space-y-2 rounded-control-sm bg-olive-soft/70 px-3 py-2.5 text-[13px] text-olive-deep"
                  >
                    <p className="leading-snug">
                      <strong>{matchedPantry.name_vi}</strong> đã được tính sẵn
                      trong mục <strong>Gia vị cơ bản</strong> bên dưới.
                    </p>
                    {onOpenPantry && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          setIsOpen(false);
                          onOpenPantry();
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-chip border border-olive-border bg-surface px-2.5 text-[12.5px] font-semibold text-olive-deep transition-colors hover:border-olive sm:min-h-[30px]"
                      >
                        Mở mục Gia vị cơ bản
                      </button>
                    )}
                  </div>
                );
              }
              return (
                <p
                  data-testid="ingredient-search-empty"
                  className="py-3 text-center text-[13px] text-muted"
                >
                  Không tìm thấy nguyên liệu khớp với &ldquo;{query}&rdquo; trong
                  danh mục.
                </p>
              );
            })()
          ) : (
            <ul
              id={listId}
              role="listbox"
              aria-label="Danh sách gợi ý nguyên liệu chính"
              className="max-h-[248px] space-y-0.5 overflow-y-auto"
            >
              {suggestions.map((item, idx) => {
                const isSelected = selectedIdSet.has(item.id);
                const isKeyboardActive = idx === activeIndex;
                const aliasHint = getMatchedAliasHint(item.slug, query);

                return (
                  <li key={item.id} role="presentation">
                    <button
                      id={optionId(item.id)}
                      ref={(element) => { if (element) optionRefs.current.set(item.id, element); else optionRefs.current.delete(item.id); }}
                      type="button"
                      role="option"
                      aria-selected={isKeyboardActive}
                      data-testid={`suggestion-item-${item.slug}`}
                      onClick={() => handleSelectSuggestion(item)}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-chip px-3 py-2 text-left transition sm:min-h-[40px] ${
                        isKeyboardActive
                          ? 'bg-primary-soft text-primary-hover'
                          : isSelected
                            ? 'bg-olive-soft text-olive-strong'
                            : 'text-ink hover:bg-canvas'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2 truncate">
                        <span className="truncate text-[14px] font-medium">
                          {item.name_vi}
                        </span>
                        {aliasHint && (
                          <span className="truncate text-[12px] font-semibold text-primary">
                            ({aliasHint})
                          </span>
                        )}
                      </div>

                      <span className="shrink-0 text-[12px] font-semibold text-muted">
                        {isSelected ? 'Đã chọn' : '+ Thêm'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
