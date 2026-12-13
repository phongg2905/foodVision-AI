import { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { listRecipes } from '../api/recipesApi';
import type { RecipeSummary } from '../api/types';

interface RecipeSearchBoxProps {
  value: string;
  onSubmit: (query: string) => void;
  onSelectRecipeId?: (recipeId: string) => void;
  label?: string;
  placeholder?: string;
  compact?: boolean;
  resetKey?: number;
  formId?: string;
  hideSubmit?: boolean;
  enableSlashShortcut?: boolean;
}

/** Draft input only drives suggestions. A deliberate submit applies the search. */
export function RecipeSearchBox({
  value,
  onSubmit,
  onSelectRecipeId,
  label = 'Tìm tên món ăn',
  placeholder = 'Tìm tên món (vd: canh cà chua)…',
  compact = false,
  resetKey = 0,
  formId,
  hideSubmit = false,
  enableSlashShortcut = false,
}: RecipeSearchBoxProps) {
  const listId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<RecipeSummary[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setDraft(value);
    setIsOpen(false);
    setActiveIndex(-1);
  }, [value, resetKey]);

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  useEffect(() => {
    if (!enableSlashShortcut) return;
    const handleSlashKey = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('[role="dialog"], dialog[open]'))
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', handleSlashKey);
    return () => document.removeEventListener('keydown', handleSlashKey);
  }, [enableSlashShortcut]);

  useEffect(() => {
    setItems([]);
    setActiveIndex(-1);
    setError(false);
    if (!isOpen || !draft.trim()) {
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    const timer = window.setTimeout(() => {
      listRecipes({ q: draft.trim(), limit: 6, offset: 0 }, controller.signal)
        .then((response) => {
          if (!controller.signal.aborted) setItems(response.items);
        })
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [draft, isOpen]);

  const submit = (query: string) => {
    const next = query.trim();
    setDraft(next);
    setIsOpen(false);
    setActiveIndex(-1);
    onSubmit(next);
  };

  const selectSuggestion = (item: RecipeSummary) => {
    setDraft(item.name_vi);
    setIsOpen(false);
    setActiveIndex(-1);
    if (onSelectRecipeId) {
      onSelectRecipeId(item.id);
      return;
    }
    onSubmit(item.name_vi);
  };

  const expanded = isOpen && draft.trim().length > 0;

  return (
    <div
      ref={wrapperRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsOpen(false);
          setActiveIndex(-1);
        }
      }}
      className={`relative min-w-0 ${compact ? 'w-full' : ''}`}
    >
      <form
        id={formId}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const highlighted = activeIndex >= 0 ? items[activeIndex] : undefined;
          submit(highlighted?.name_vi ?? draft);
        }}
        className={`fv-search-control fv-recipe-search-control flex items-center gap-2 ${
          compact
            ? 'min-h-[42px] rounded-control border border-border-strong bg-surface px-3'
            : 'min-h-[48px] rounded-control border border-border-strong bg-canvas/60 pl-3 pr-1.5'
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={
            expanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          value={draft}
          maxLength={100}
          placeholder={placeholder}
          onFocus={() => {
            if (draft.trim()) setIsOpen(true);
          }}
          onChange={(event) => {
            setDraft(event.target.value);
            setItems([]);
            setActiveIndex(-1);
            setIsLoading(Boolean(event.target.value.trim()));
            setIsOpen(Boolean(event.target.value.trim()));
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) {
              if (event.key === 'Enter') event.preventDefault();
              return;
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              setIsOpen(false);
              setActiveIndex(-1);
            }
            if (
              (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
              items.length
            ) {
              event.preventDefault();
              setIsOpen(true);
              setActiveIndex((previous) =>
                event.key === 'ArrowDown'
                  ? (previous + 1) % items.length
                  : previous <= 0
                    ? items.length - 1
                    : previous - 1
              );
            }
          }}
          className="fv-search-input fv-recipe-search-input min-h-[44px] min-w-0 w-full border-0 bg-transparent py-2.5 text-[14px] text-ink placeholder:text-muted focus:outline-none sm:min-h-[40px]"
        />
        {draft && (
          <button
            type="button"
            aria-label="Xóa nội dung tìm món"
            onClick={() => {
              setDraft('');
              setItems([]);
              setIsOpen(false);
              setActiveIndex(-1);
              if (value.trim()) {
                onSubmit('');
              }
              inputRef.current?.focus();
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-chip text-muted transition hover:bg-warm hover:text-ink sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {!compact && !hideSubmit && (
          <button
            type="submit"
            className="min-h-[44px] shrink-0 rounded-control-sm bg-primary px-4 text-[14px] font-semibold text-white transition hover:bg-primary-hover sm:min-h-[38px]"
          >
            Tìm
          </button>
        )}
      </form>

      {expanded && (
        <div className="absolute left-0 right-0 z-dropdown mt-2 overflow-hidden rounded-panel border border-border bg-surface shadow-popover sm:min-w-[300px]">
          {isLoading ? (
            <p role="status" className="px-4 py-3 text-[13.5px] text-muted">
              Đang tìm gợi ý…
            </p>
          ) : error ? (
            <p role="status" className="px-4 py-3 text-[13.5px] text-danger">
              Chưa tải được gợi ý. Bạn vẫn có thể nhấn Enter để tìm.
            </p>
          ) : items.length === 0 ? (
            <p role="status" className="px-4 py-3 text-[13.5px] text-muted">
              Chưa có gợi ý khớp từ khóa.
            </p>
          ) : null}

          {items.length > 0 && (
            <ul
              id={listId}
              role="listbox"
              aria-label="Gợi ý tên món ăn"
              className="max-h-72 overflow-y-auto p-1.5"
            >
              {items.map((item, index) => (
                <li role="presentation" key={item.id}>
                  <button
                    id={`${listId}-${index}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={activeIndex === index}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => selectSuggestion(item)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-control-sm px-3 py-2 text-left text-[14px] transition ${
                      activeIndex === index
                        ? 'bg-primary-soft text-primary-hover'
                        : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    <span className="font-medium">{item.name_vi}</span>
                    <span className="shrink-0 text-[12px] text-muted tabular-nums">
                      {item.total_minutes} phút
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => submit(draft)}
            className="min-h-[44px] w-full border-t border-border bg-canvas/60 px-4 py-2.5 text-left text-[13.5px] font-semibold text-primary transition hover:bg-warm/60"
          >
            Tìm tất cả món khớp “{draft.trim()}” →
          </button>
        </div>
      )}
    </div>
  );
}
