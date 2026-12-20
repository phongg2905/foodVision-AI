import React from 'react';
import { Camera, ChevronDown, Plus, Search, X } from 'lucide-react';
import { KITCHEN_STARTER_COMBOS } from '../utils/kitchenBasketHelpers';

export interface KitchenActions {
  onOpenCamera: () => void;
  onOpenStarterCombos: () => void;
  onSelectStarter: (slugs: string[], sourceRect: DOMRect) => void;
}

interface KitchenSearchHeaderProps extends KitchenActions {
  query: string;
  onQueryChange: (query: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
}

export function KitchenSearchHeader({
  query, onQueryChange, searchInputRef, onOpenCamera, onOpenStarterCombos, onSelectStarter,
}: KitchenSearchHeaderProps) {
  return (
    <header className="mb-5 border-b border-border pb-3 pt-2 sm:mb-6 sm:pb-4 sm:pt-5">
      <h1 className="font-serif text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[44px]">
        Hôm nay <em className="text-primary">nấu gì?</em>
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
        Chọn nguyên liệu có sẵn hoặc quét ảnh để tìm món phù hợp.
      </p>

      <div className="mt-4 flex items-stretch gap-2 sm:mt-5 sm:gap-3">
        <div className="fv-search-control flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-control border border-border-strong bg-surface pl-3 pr-1 sm:min-h-14 sm:gap-3 sm:pl-5 sm:pr-3">
          <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={event => onQueryChange(event.target.value)}
            placeholder="Tìm nguyên liệu…"
            aria-label="Tìm nguyên liệu đang có"
            aria-keyshortcuts="/"
            data-testid="ingredient-gallery-search"
            autoComplete="off"
            className="fv-search-input fv-recipe-search-input min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-muted"
          />
          {query ? (
            <button
              type="button"
              aria-label="Xóa từ khóa tìm nguyên liệu"
              onClick={() => { onQueryChange(''); searchInputRef.current?.focus(); }}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted hover:bg-warm hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <kbd aria-hidden="true" className="hidden rounded-chip border border-border bg-canvas px-2 py-0.5 text-sm text-muted md:block">/</kbd>
          )}
        </div>
        <button
          type="button"
          data-testid="kitchen-camera-mode-tab"
          onClick={onOpenCamera}
          aria-label="Quét ảnh AI"
          aria-haspopup="dialog"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover sm:px-6 sm:text-base"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
          <span className="max-[379px]:sr-only">Quét ảnh AI</span>
        </button>
      </div>

      <div role="group" aria-label="Thêm nhanh nguyên liệu" className="mt-2 flex flex-wrap items-center gap-x-1 max-[429px]:justify-between sm:gap-x-3">
        <button
          type="button"
          data-testid="kitchen-starter-combos-btn"
          aria-haspopup="dialog"
          aria-label="Xem thành phần các giỏ mẫu"
          onClick={onOpenStarterCombos}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-primary max-[359px]:text-[13px]"
        >
          Giỏ mẫu <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
        {KITCHEN_STARTER_COMBOS.map(combo => (
          <button
            key={combo.id}
            type="button"
            data-testid={`quick-${combo.id}`}
            aria-label={`Thêm giỏ ${combo.title}. ${combo.subtitle}`}
            title={combo.subtitle}
            onClick={event => onSelectStarter(combo.slugs, event.currentTarget.getBoundingClientRect())}
            className="inline-flex min-h-11 items-center gap-1 rounded-chip text-sm font-medium text-primary hover:bg-primary-soft hover:text-primary-hover max-[359px]:text-[13px] min-[430px]:px-1.5 sm:px-2"
          >
            <Plus className="hidden h-4 w-4 min-[430px]:block" aria-hidden="true" />
            {combo.shortTitle}
          </button>
        ))}
      </div>
    </header>
  );
}
