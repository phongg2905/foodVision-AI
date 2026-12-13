import React, { useEffect, useId, useRef, useState, lazy } from 'react';
import { ArrowDown, ArrowUp, Camera, ChevronDown, ChevronLeft, ChevronRight, Clock, RotateCcw, Search, ShieldCheck, Star, Utensils, X } from 'lucide-react';
import { Ingredient, RecommendDraftPayload } from '../../shared/api/types';
import {
  listPantryIngredients,
  searchMainIngredients,
} from '../../shared/api/ingredientsApi';
import { Button, InlineAlert, TextInput } from '../../shared/ui';
import { IngredientSearchBox } from './components/IngredientSearchBox';
import { SelectedIngredientsList } from './components/SelectedIngredientsList';
import { PantryToggleBar } from './components/PantryToggleBar';
import { DesiredTimeSelector } from '../../shared/components/DesiredTimeSelector';
import { FeatureBoundary } from '../../shared/ui/FeatureBoundary';
import { matchesIngredientQuery } from '../../shared/utils/vietnamese';
const VisionScanPanel = lazy(() => import('../vision/VisionScanPanel').then(module => ({ default: module.VisionScanPanel })));

export interface IngredientKitchenViewProps {
  selectedIngredients: Ingredient[];
  onSelectedIngredientsChange: (ingredients: Ingredient[]) => void;
  excludedPantryIds: string[];
  onExcludedPantryIdsChange: (ids: string[]) => void;
  mainIngredientIds?: string[];
  onMainIngredientIdsChange?: (ids: string[]) => void;
  desiredMinutes?: number | null;
  onDesiredMinutesChange?: (minutes: number | null) => void;
  scanId?: string | null;
  onScanIdChange?: (scanId: string | null) => void;
  onTriggerRecommend?: (payload: RecommendDraftPayload) => void;
  studioMode?: boolean;
  studioSearchEnabled?: boolean;
  timeLimitMode?: 'prefer' | 'limit';
  onTimeLimitModeChange?: (mode: 'prefer' | 'limit') => void;
  allergicCount?: number;
  onOpenPreferences?: () => void;
  openCameraRequest?: boolean;
  onCameraRequestHandled?: () => void;
  sharedMainIngredients?: Ingredient[];
  sharedPantryIngredients?: Ingredient[];
  sharedPantryStatus?: 'loading' | 'ready' | 'error';
  sharedCatalogError?: boolean;
  onRetrySharedCatalog?: () => void;
}

const POPULAR_SLUGS = [
  'dau-hu',
  'ca-chua',
  'trung-ga',
  'thit-ba-chi',
  'thit-bo',
  'tom',
];
const SELECTED_INGREDIENTS_PAGE_SIZE = 6;

export const IngredientKitchenView: React.FC<IngredientKitchenViewProps> = ({
  selectedIngredients,
  onSelectedIngredientsChange,
  excludedPantryIds,
  onExcludedPantryIdsChange,
  mainIngredientIds: controlledMainIds,
  onMainIngredientIdsChange,
  desiredMinutes: controlledDesiredMinutes,
  onDesiredMinutesChange,
  scanId: controlledScanId,
  onScanIdChange,
  onTriggerRecommend,
  studioMode = false,
  studioSearchEnabled = true,
  timeLimitMode = 'prefer',
  onTimeLimitModeChange,
  allergicCount = 0,
  onOpenPreferences,
  openCameraRequest = false,
  onCameraRequestHandled,
  sharedMainIngredients,
  sharedPantryIngredients,
  sharedPantryStatus,
  sharedCatalogError,
  onRetrySharedCatalog,
}) => {
  const hasSharedCatalog =
    sharedMainIngredients !== undefined && sharedPantryIngredients !== undefined;
  const labelId = useId();
  const selectedHeadingId = useId();
  const barRef = useRef<HTMLDivElement | null>(null);
  const popoverRegionRef = useRef<HTMLDivElement | null>(null);
  const pantryTriggerRef = useRef<HTMLButtonElement | null>(null);
  const timeTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [localCatalogIngredients, setLocalCatalogIngredients] = useState<Ingredient[]>(
    []
  );
  const [localPantryItems, setLocalPantryItems] = useState<Ingredient[]>([]);
  const [localPantryStatus, setLocalPantryStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [localCatalogError, setLocalCatalogError] = useState(false);
  const [catalogRetryTick, setCatalogRetryTick] = useState(0);

  const catalogIngredients = hasSharedCatalog
    ? sharedMainIngredients
    : localCatalogIngredients;
  const pantryItems = hasSharedCatalog
    ? sharedPantryIngredients
    : localPantryItems;
  const pantryStatus = hasSharedCatalog
    ? (sharedPantryStatus ?? 'ready')
    : localPantryStatus;
  const catalogError = hasSharedCatalog
    ? Boolean(sharedCatalogError)
    : localCatalogError;
  const [internalMainIds, setInternalMainIds] = useState<string[]>([]);
  const [internalDesiredMinutes, setInternalDesiredMinutes] = useState<
    number | null
  >(null);
  const [internalScanId, setInternalScanId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<
    'none' | 'pantry' | 'time' | 'camera'
  >('none');

  useEffect(() => {
    if (!openCameraRequest) return;
    setOpenPopover('camera');
    onCameraRequestHandled?.();
  }, [openCameraRequest, onCameraRequestHandled]);

  const [showQuickPick, setShowQuickPick] = useState<boolean>(
    () => selectedIngredients.length === 0
  );
  const [isMobileRailExpanded, setIsMobileRailExpanded] = useState<boolean>(
    () => selectedIngredients.length === 0
  );
  const prevSelectedCountRef = useRef<number>(selectedIngredients.length);
  const [isBarScrolledPast, setIsBarScrolledPast] = useState(false);
  const [lastClearedDraft, setLastClearedDraft] = useState<{
    ingredients: Ingredient[];
    mainIds: string[];
  } | null>(null);
  const [submittedPayload, setSubmittedPayload] =
    useState<RecommendDraftPayload | null>(null);
  const [selectedQuery, setSelectedQuery] = useState('');
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);

  const hasSelectedIngredients = selectedIngredients.length > 0;

  useEffect(() => {
    setIsBarScrolledPast(false);
    if (!studioMode || !hasSelectedIngredients || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const node = barRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsBarScrolledPast(
          !entry.isIntersecting &&
            entry.boundingClientRect.height > 0 &&
            entry.boundingClientRect.bottom < 72
        );
      },
      { threshold: 0, rootMargin: '-72px 0px 0px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [studioMode, hasSelectedIngredients]);

  useEffect(() => {
    if (!studioMode) return;
    const onKeySlash = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      barRef.current
        ?.querySelector<HTMLInputElement>('input[aria-label="Nhập nguyên liệu đang có"]')
        ?.focus();
    };
    window.addEventListener('keydown', onKeySlash);
    return () => window.removeEventListener('keydown', onKeySlash);
  }, [studioMode]);

  useEffect(() => {
    const prev = prevSelectedCountRef.current;
    const curr = selectedIngredients.length;
    if (prev === 0 && curr >= 2) {
      setShowQuickPick(false);
      setIsMobileRailExpanded(false);
    } else if (prev > 0 && curr === 0) {
      setShowQuickPick(true);
      setIsMobileRailExpanded(true);
    }
    prevSelectedCountRef.current = curr;
  }, [selectedIngredients.length]);

  const activeMainIds = controlledMainIds ?? internalMainIds;
  const setActiveMainIds = (nextIds: string[]) => {
    if (onMainIngredientIdsChange) {
      onMainIngredientIdsChange(nextIds);
    } else {
      setInternalMainIds(nextIds);
    }
  };

  const activeDesiredMinutes =
    controlledDesiredMinutes !== undefined
      ? controlledDesiredMinutes
      : internalDesiredMinutes;
  const setActiveDesiredMinutes = (minutes: number | null) => {
    if (onDesiredMinutesChange) {
      onDesiredMinutesChange(minutes);
    } else {
      setInternalDesiredMinutes(minutes);
    }
  };

  const activeScanId =
    controlledScanId !== undefined ? controlledScanId : internalScanId;
  const setActiveScanId = (nextScanId: string | null) => {
    if (onScanIdChange) {
      onScanIdChange(nextScanId);
    } else {
      setInternalScanId(nextScanId);
    }
  };

  const selectedIdSet = new Set(selectedIngredients.map((item) => item.id));
  const mainIdSet = new Set(activeMainIds);
  const ingredientBySlug = new Map(
    catalogIngredients.map((item) => [item.slug, item])
  );

  useEffect(() => {
    if (openPopover !== 'pantry' && openPopover !== 'time') return;
    const handleOutside = (e: MouseEvent) => {
      if (
        popoverRegionRef.current &&
        !popoverRegionRef.current.contains(e.target as Node)
      ) {
        setOpenPopover('none');
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const closing = openPopover;
      setOpenPopover('none');
      if (closing === 'pantry') pantryTriggerRef.current?.focus();
      if (closing === 'time') timeTriggerRef.current?.focus();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [openPopover]);

  useEffect(() => {
    if (hasSharedCatalog) return;
    let isCancelled = false;
    const controller = new AbortController();
    setLocalPantryStatus('loading');
    setLocalCatalogError(false);
    listPantryIngredients(controller.signal)
      .then((res) => {
        if (isCancelled) return;
        const filteredPantry = res.items.filter(
          (item) => item.category === 'pantry' && item.is_active
        );
        setLocalPantryItems(filteredPantry);
        setLocalPantryStatus('ready');
      })
      .catch(() => {
        if (!isCancelled) {
          setLocalCatalogError(true);
          setLocalPantryStatus('error');
        }
      });

    searchMainIngredients('', 50, 0, controller.signal)
      .then((res) => {
        if (isCancelled) return;
        const filteredMain = res.items.filter(
          (item) => item.category !== 'pantry' && item.is_active
        );
        setLocalCatalogIngredients(filteredMain);
      })
      .catch(() => {
        if (!isCancelled) setLocalCatalogError(true);
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [hasSharedCatalog, catalogRetryTick]);

  const handleAddIngredient = (candidate: Ingredient) => {
    if (!candidate.is_active || candidate.category === 'pantry') return;
    if (selectedIngredients.some((item) => item.id === candidate.id)) {
      return;
    }
    setLastClearedDraft(null);
    onSelectedIngredientsChange([...selectedIngredients, candidate]);
    setActiveScanId(null);
    setSubmittedPayload(null);
  };

  const handleAddFromSearchBox = (candidate: Ingredient) => {
    handleAddIngredient(candidate);
    setShowQuickPick(false);
  };

  const handleRemoveIngredient = (ingredientId: string) => {
    setActiveScanId(null);
    onSelectedIngredientsChange(
      selectedIngredients.filter((item) => item.id !== ingredientId)
    );
    if (activeMainIds.includes(ingredientId)) {
      setActiveMainIds(activeMainIds.filter((id) => id !== ingredientId));
    }
    setSubmittedPayload(null);
  };

  const handleToggleIngredient = (candidate: Ingredient) => {
    if (selectedIdSet.has(candidate.id)) {
      handleRemoveIngredient(candidate.id);
    } else {
      handleAddIngredient(candidate);
    }
  };

  const handleClearAllIngredients = () => {
    if (selectedIngredients.length > 0) {
      setLastClearedDraft({
        ingredients: selectedIngredients,
        mainIds: activeMainIds,
      });
    }
    onSelectedIngredientsChange([]);
    setSelectedQuery('');
    setSelectedPageIndex(0);
    setActiveMainIds([]);
    setActiveScanId(null);
    setScanNotice(null);
    setSubmittedPayload(null);
  };

  const handleUndoClearAll = () => {
    if (!lastClearedDraft) return;
    onSelectedIngredientsChange(lastClearedDraft.ingredients);
    setActiveMainIds(lastClearedDraft.mainIds);
    setLastClearedDraft(null);
  };

  const focusVietnameseSearchInput = () => {
    window.setTimeout(() => {
      const input = barRef.current?.querySelector<HTMLInputElement>(
        'input[aria-label="Nhập nguyên liệu đang có"]'
      );
      input?.focus();
    }, 0);
  };

  const handleConfirmHitlIngredients = (
    confirmedIngredients: Ingredient[],
    nextScanId: string | null
  ) => {
    const mergedMap = new Map<string, Ingredient>();
    for (const existing of selectedIngredients) {
      mergedMap.set(existing.id, existing);
    }
    const scanIngredientIds = new Set<string>();
    for (const confirmed of confirmedIngredients) {
      if (confirmed.category !== 'pantry' && confirmed.is_active && !pantryItems.some((item) => item.id === confirmed.id)) {
        scanIngredientIds.add(confirmed.id);
        mergedMap.set(confirmed.id, confirmed);
      }
    }
    const mergedList = Array.from(mergedMap.values());
    const newlyAdded = mergedList.filter((item) => !selectedIdSet.has(item.id)).length;
    setScanNotice(`Đã thêm ${newlyAdded} nguyên liệu mới từ ảnh; các mục đã có được gộp lại. Bạn có thể bổ sung nguyên liệu hoặc xem món gợi ý bên dưới.`);
    onSelectedIngredientsChange(mergedList);
    // Recommendations with a scan ID also update that scan in history.
    const matchesScan = mergedList.every((item) => scanIngredientIds.has(item.id));
    setActiveScanId(matchesScan ? nextScanId : null);
    setShowQuickPick(false);
    setIsMobileRailExpanded(false);
    setOpenPopover('none');
    setSubmittedPayload(null);
  };

  const handleFallbackToManualSearch = () => {
    setOpenPopover('none');
    focusVietnameseSearchInput();
  };

  const handleToggleMainIngredient = (ingredientId: string) => {
    const exists = activeMainIds.includes(ingredientId);
    const updated = exists
      ? activeMainIds.filter((id) => id !== ingredientId)
      : [...activeMainIds, ingredientId];
    setActiveMainIds(updated);
    setSubmittedPayload(null);
  };

  const handleTogglePantryItem = (pantryId: string) => {
    const exists = excludedPantryIds.includes(pantryId);
    const updated = exists
      ? excludedPantryIds.filter((id) => id !== pantryId)
      : [...excludedPantryIds, pantryId];
    onExcludedPantryIdsChange(updated);
    setSubmittedPayload(null);
  };

  const handleResetPantryDefault = () => {
    onExcludedPantryIdsChange([]);
    setSubmittedPayload(null);
  };

  const canRecommend = selectedIngredients.some((item) => item.category !== 'pantry' && item.is_active);
  const validMainIds = activeMainIds.filter((id) => selectedIdSet.has(id));
  const computedDesiredHours =
    typeof activeDesiredMinutes === 'number' && activeDesiredMinutes > 0
      ? Math.round((activeDesiredMinutes / 60) * 10000) / 10000
      : undefined;

  const currentDraftPayload: RecommendDraftPayload = {
    ingredient_ids: selectedIngredients.map((item) => item.id),
    excluded_pantry_ids: excludedPantryIds,
    ...(validMainIds.length > 0 ? { main_ingredient_ids: validMainIds } : {}),
    ...(computedDesiredHours !== undefined
      ? { desired_hours: computedDesiredHours }
      : {}),
    ...(activeScanId ? { scan_id: activeScanId } : {}),
  };

  const handleRecommendClick = () => {
    if (!canRecommend) return;
    setSubmittedPayload(currentDraftPayload);
    onTriggerRecommend?.(currentDraftPayload);
  };

  const popularItems = POPULAR_SLUGS.map((slug) => ingredientBySlug.get(slug))
    .filter((item): item is Ingredient => Boolean(item))
    .slice(0, 12);

  const totalPantryCount = pantryItems.length || 5;
  const availablePantryCount = Math.max(
    0,
    pantryItems.filter((item) => !excludedPantryIds.includes(item.id)).length
  );

  const timeModeControls =
    onTimeLimitModeChange && activeDesiredMinutes !== null ? (
      <div
        role="group"
        aria-label="Cách áp dụng thời gian"
        className="mt-2 space-y-1.5 border-t border-border/80 pt-2"
      >
        <div className="grid grid-cols-2 gap-1 rounded-control-sm border border-border bg-surface p-0.5">
          <button
            type="button"
            aria-pressed={timeLimitMode === 'prefer'}
            aria-label="Ưu tiên gần thời gian này"
            onClick={() => onTimeLimitModeChange('prefer')}
            className={`min-h-[44px] rounded-[7px] px-2 text-[12px] transition-colors sm:min-h-[28px] ${
              timeLimitMode === 'prefer'
                ? 'bg-primary-soft font-semibold text-primary-hover'
                : 'font-medium text-muted hover:text-ink'
            }`}
          >
            Ưu tiên ~{activeDesiredMinutes}p
          </button>
          <button
            type="button"
            aria-pressed={timeLimitMode === 'limit'}
            aria-label="Chỉ món không quá thời gian này"
            onClick={() => onTimeLimitModeChange('limit')}
            className={`min-h-[44px] rounded-[7px] px-2 text-[12px] transition-colors sm:min-h-[28px] ${
              timeLimitMode === 'limit'
                ? 'bg-primary-soft font-semibold text-primary-hover'
                : 'font-medium text-muted hover:text-ink'
            }`}
          >
            Không quá {activeDesiredMinutes}p
          </button>
        </div>
        <p className="text-[12px] leading-snug text-muted">
          {timeLimitMode === 'limit'
            ? `Ẩn hẳn món nấu lâu hơn ${activeDesiredMinutes} phút.`
            : `Xếp món gần ${activeDesiredMinutes} phút lên trước; món lâu hơn vẫn hiện.`}
        </p>
      </div>
    ) : null;

  const catalogNotice = catalogError ? (
    <InlineAlert
      tone="warning"
      className="mb-4"
      action={
        <button
          type="button"
          className="min-h-[38px] rounded-chip border border-warning px-3 text-[13px] font-semibold text-warning hover:bg-surface"
          onClick={() =>
            hasSharedCatalog
              ? onRetrySharedCatalog?.()
              : setCatalogRetryTick((n) => n + 1)
          }
        >
          Tải lại danh mục
        </button>
      }
    >
      Chưa tải đủ danh mục nguyên liệu hoặc gia vị. Các lựa chọn đã có vẫn được
      giữ nguyên.
    </InlineAlert>
  ) : null;

  /* =========================================================================
     CHẾ ĐỘ STUDIO CỘT TRÁI CỐ ĐỊNH TRÊN TRANG "HÔM NAY NẤU GÌ?"
     Giữ nguyên vị trí khung tìm kiếm & gợi ý thêm khi chọn 0 -> 1 -> N nguyên liệu.
     ========================================================================= */
  if (studioMode) {
    const hasSelection = selectedIngredients.length > 0;
    const hasLargeSelection = selectedIngredients.length > SELECTED_INGREDIENTS_PAGE_SIZE;
    const matchingSelection = selectedQuery.trim()
      ? selectedIngredients.filter((item) => matchesIngredientQuery(item, selectedQuery))
      : selectedIngredients;
    const selectedPageCount = Math.ceil(matchingSelection.length / SELECTED_INGREDIENTS_PAGE_SIZE);
    const selectedPage = Math.min(selectedPageIndex, Math.max(0, selectedPageCount - 1));
    const selectedStart = selectedPage * SELECTED_INGREDIENTS_PAGE_SIZE;
    const visibleSelection = matchingSelection.slice(selectedStart, selectedStart + SELECTED_INGREDIENTS_PAGE_SIZE);
    const showExpandedControls = !hasSelection || isMobileRailExpanded;
    const isPantryModified = excludedPantryIds.length > 0;
    const isTimeActive = activeDesiredMinutes !== null;
    const hasAllergies = allergicCount > 0;
    const remainingPopularItems = popularItems.filter(
      (item) => !selectedIdSet.has(item.id)
    );

    /* Chip gợi ý phụ trong cột Giỏ bếp: chỉ hiện món CHƯA có trong giỏ,
       cỡ gọn và nét đứt mảnh để tách biệt rõ với chip nguyên liệu đang chọn. */
    const renderCompactAddChips = () =>
      remainingPopularItems.map((item) => (
        <button
          key={item.id}
          type="button"
          data-testid={
            isDropdownOpen
              ? `category-chip-${item.slug}`
              : `suggestion-item-${item.slug}`
          }
          aria-label={`Thêm ${item.name_vi} vào giỏ bếp`}
          onClick={() => handleToggleIngredient(item)}
          className="inline-flex min-h-[44px] items-center rounded-chip border border-dashed border-border-hover bg-canvas/70 px-2.5 py-0.5 text-[12.5px] font-normal text-muted transition-colors hover:border-primary hover:bg-primary-soft/60 hover:text-primary-hover sm:min-h-[28px] sm:px-2 sm:text-[12px]"
        >
          <span>+ {item.name_vi}</span>
        </button>
      ));

    const visionModalNode =
      openPopover === 'camera' ? (
        <FeatureBoundary
          resetKey="scan"
          onBack={handleFallbackToManualSearch}
        >
          <VisionScanPanel
            catalogIngredients={catalogIngredients}
            pantryIngredientIds={pantryItems.map((item) => item.id)}
            onConfirmHitlIngredients={handleConfirmHitlIngredients}
            onFallbackToManual={handleFallbackToManualSearch}
            onClose={() => setOpenPopover('none')}
          />
        </FeatureBoundary>
      ) : null;

    return (
      <>
        {hasSelection && isBarScrolledPast && (
          <div
            data-testid="kitchen-sticky-summary"
            style={{ top: 'var(--fv-header-height, 70px)' }}
            className="fixed inset-x-0 z-sticky border-b border-border bg-canvas/95 shadow-sm backdrop-blur-sm lg:hidden"
          >
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
              <p className="min-w-0 truncate text-[13px] text-ink">
                <strong className="font-semibold tabular-nums">
                  {selectedIngredients.length} nguyên liệu:
                </strong>{' '}
                <span className="text-muted">
                  {selectedIngredients
                    .slice(0, hasLargeSelection ? 2 : SELECTED_INGREDIENTS_PAGE_SIZE)
                    .map((item) =>
                      mainIdSet.has(item.id) ? `${item.name_vi} ★` : item.name_vi
                    )
                    .join(', ')}
                  {hasLargeSelection && '…'}
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsMobileRailExpanded(true);
                  barRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                  focusVietnameseSearchInput();
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-chip border border-border-strong bg-surface px-3 text-[12.5px] font-semibold text-primary transition-colors hover:border-primary hover:bg-primary-soft sm:min-h-[36px]"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chỉnh sửa</span>
              </button>
            </div>
          </div>
        )}

        <section
          ref={barRef}
          aria-labelledby={labelId}
          data-testid="kitchen-pantry-rail"
          className="relative w-full space-y-3 rounded-card border border-border bg-surface p-3.5 shadow-card sm:p-4"
        >
          {!hasSharedCatalog && catalogNotice}
          {scanNotice && (
            <p
              role="status"
              className="rounded-control bg-olive-soft px-3 py-2 text-[13px] text-olive-text"
            >
              {scanNotice}
            </p>
          )}

          {/* Đầu cột Giỏ bếp: cố định vị trí giữa trạng thái trống và có nguyên liệu */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={labelId} className="font-serif text-[18px] font-bold text-ink">
              Giỏ bếp của bạn
            </h2>

            <div className="flex items-center gap-1.5">
              <Button
                variant={openPopover === 'camera' ? 'primary' : 'outline'}
                size="sm"
                data-testid="kitchen-camera-mode-tab"
                aria-expanded={openPopover === 'camera'}
                leftIcon={
                  <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                }
                onClick={() =>
                  setOpenPopover((prev) =>
                    prev === 'camera' ? 'none' : 'camera'
                  )
                }
                className={`min-h-[44px] px-3 text-[12.5px] sm:min-h-[34px] ${
                  openPopover === 'camera'
                    ? 'border-primary'
                    : 'border-primary bg-primary-soft text-primary-hover hover:bg-primary hover:text-white'
                }`}
              >
                Quét ảnh
              </Button>

              {hasSelection && (
                <button
                  type="button"
                  data-testid="mobile-rail-toggle-btn"
                  aria-expanded={isMobileRailExpanded}
                  onClick={() => setIsMobileRailExpanded((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-border-strong bg-canvas px-3 text-[12.5px] font-semibold text-ink transition-colors hover:border-ink lg:hidden"
                >
                  <span>{isMobileRailExpanded ? 'Thu gọn' : 'Thêm / Lọc'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      isMobileRailExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          </div>

          {/* Khu nhập & chọn nhanh cố định trên cùng: bấm chọn món 1 không làm nhảy ô nhập hay chip */}
          <div
            className={
              showExpandedControls ? 'space-y-2.5' : 'hidden space-y-2.5 lg:block'
            }
          >
            <IngredientSearchBox
              selectedIngredients={selectedIngredients}
              onAddIngredient={handleAddFromSearchBox}
              onDropdownOpenChange={setIsDropdownOpen}
              pantryIngredients={pantryItems}
              onOpenPantry={() => setOpenPopover('pantry')}
            />

            {(popularItems.length === 0 || remainingPopularItems.length > 0) && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="toggle-quick-ingredients"
                  aria-expanded={showQuickPick}
                  onClick={() => {
                    setShowQuickPick((prev) => !prev);
                    setOpenPopover((prev) =>
                      prev === 'pantry' || prev === 'time' ? 'none' : prev
                    );
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-chip px-0.5 text-[12px] font-medium text-muted transition-colors hover:text-primary sm:min-h-[26px]"
                >
                  <span>
                    {showQuickPick
                      ? hasSelection
                        ? 'Gợi ý thêm'
                        : 'Chọn nhanh phổ biến'
                      : remainingPopularItems.length > 0
                        ? `+ Gợi ý thêm (${remainingPopularItems.length})`
                        : '+ Gợi ý thêm'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      showQuickPick ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {showQuickPick && remainingPopularItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderCompactAddChips()}
                  </div>
                )}
              </div>
            )}
          </div>

          <section
            aria-labelledby={selectedHeadingId}
            className="space-y-2 rounded-control border border-border bg-canvas px-3 py-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <div className="flex min-w-0 items-center gap-2">
                <h3 id={selectedHeadingId} className="text-sm font-semibold text-ink">
                  Nguyên liệu đã chọn
                </h3>
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-primary-hover">
                  {selectedIngredients.length}
                </span>
              </div>
              {hasSelection && (
                <button
                  type="button"
                  onClick={handleClearAllIngredients}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-chip px-1.5 text-xs font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger sm:min-h-[28px]"
                >
                  {hasLargeSelection || selectedQuery ? 'Xóa cả giỏ' : 'Xóa hết'}
                </button>
              )}
            </div>

            {hasSelection && (hasLargeSelection || selectedQuery) && (
              <TextInput
                type="search"
                label="Tìm trong nguyên liệu đã chọn"
                srOnlyLabel
                placeholder="Tìm trong giỏ"
                value={selectedQuery}
                onChange={(event) => {
                  setSelectedQuery(event.target.value);
                  setSelectedPageIndex(0);
                }}
              />
            )}

            {visibleSelection.length > 0 ? (
              <ul className="flex flex-wrap items-center gap-2">
                {visibleSelection.map((item) => {
                  const isMain = mainIdSet.has(item.id);
                  return (
                    <li
                      key={item.id}
                      data-testid={`selected-chip-${item.slug}`}
                      className={`inline-flex min-h-[44px] min-w-0 max-w-full items-stretch rounded-chip border text-[13px] transition-colors sm:min-h-[36px] ${
                        isMain
                          ? 'border-primary bg-primary-soft font-semibold text-primary-hover'
                          : 'border-olive-hover bg-olive-soft font-medium text-olive-deep'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`toggle-main-${item.slug}`}
                        aria-pressed={isMain}
                        aria-label={`Ưu tiên dùng ${item.name_vi}`}
                        title={
                          isMain
                            ? 'Đang ưu tiên dùng nguyên liệu này (bấm để bỏ ưu tiên)'
                            : 'Bấm ngôi sao để ưu tiên dùng nguyên liệu này'
                        }
                        onClick={() => handleToggleMainIngredient(item.id)}
                        className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 py-1 pl-3 pr-2.5 text-left sm:min-h-[36px]"
                      >
                        <Star
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isMain
                              ? 'fill-primary text-primary'
                              : 'text-olive'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="[overflow-wrap:anywhere]">{item.name_vi}</span>
                        {isMain && (
                          <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[12px] font-bold leading-none text-primary-hover">
                            Ưu tiên
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa ${item.name_vi}`}
                        onClick={() => {
                          handleRemoveIngredient(item.id);
                          if (visibleSelection.length === 1 && selectedPage > 0) {
                            setSelectedPageIndex(selectedPage - 1);
                          }
                        }}
                        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-r-chip border-l px-2 transition-colors sm:min-h-[36px] sm:min-w-[34px] ${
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
            ) : hasSelection ? (
              <p role="status" className="text-[13px] text-muted">Không có nguyên liệu khớp trong giỏ.</p>
            ) : lastClearedDraft ? (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink"
              >
                <span>
                  Đã xóa {lastClearedDraft.ingredients.length} nguyên liệu khỏi
                  tủ bếp.
                </span>
                <button
                  type="button"
                  onClick={handleUndoClearAll}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-chip px-2 text-[12.5px] font-semibold text-primary hover:bg-primary-soft sm:min-h-[28px]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hoàn tác</span>
                </button>
              </div>
            ) : (
              <p className="text-[13px] text-muted">Tìm hoặc quét ảnh để thêm nguyên liệu.</p>
            )}

            {selectedPageCount > 1 && (
              <nav aria-label="Trang nguyên liệu đã chọn" className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Trang nguyên liệu trước"
                  disabled={selectedPage === 0}
                  onClick={() => setSelectedPageIndex(selectedPage - 1)}
                  className="min-w-[44px] px-0"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <p role="status" className="text-center text-xs tabular-nums text-muted">
                  {selectedStart + 1}–{selectedStart + visibleSelection.length} trên {matchingSelection.length}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Trang nguyên liệu sau"
                  disabled={selectedPage + 1 === selectedPageCount}
                  onClick={() => setSelectedPageIndex(selectedPage + 1)}
                  className="min-w-[44px] px-0"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </nav>
            )}

            {hasSelection && validMainIds.length === 0 && (
              <p data-testid="studio-star-hint" className="text-xs leading-snug text-muted">
                Chạm{' '}
                <Star className="mx-0.5 inline h-3 w-3 align-[-2px] text-primary" aria-hidden="true" />{' '}
                để ưu tiên nguyên liệu chính.
              </p>
            )}
          </section>

          {!studioSearchEnabled && (
            <Button
              type="button"
              variant="primary"
              data-testid="kitchen-find-recipes"
              disabled={!canRecommend}
              onClick={handleRecommendClick}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              className="w-full"
            >
              Tìm món
            </Button>
          )}

          {studioSearchEnabled && hasSelection && isMobileRailExpanded && (
            <button
              type="button"
              data-testid="mobile-jump-to-results-btn"
              onClick={() => {
                setIsMobileRailExpanded(false);
                document
                  .getElementById('live-recommendations-panel')
                  ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-control bg-primary px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-primary-hover lg:hidden"
            >
              <span>Xem món gợi ý</span>
              <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}

          {/* Bảng tùy chỉnh ngữ cảnh mở trực tiếp trong cột trái */}
          <div
            ref={popoverRegionRef}
            className={
              showExpandedControls
                ? 'divide-y divide-border border-t border-border pt-1'
                : 'hidden divide-y divide-border border-t border-border pt-1 lg:block'
            }
          >
              {/* 1. Gia vị cơ bản */}
              <div className="py-1">
                <button
                  ref={pantryTriggerRef}
                  type="button"
                  data-testid="studio-pantry-trigger"
                  aria-expanded={openPopover === 'pantry'}
                  onClick={() =>
                    setOpenPopover((prev) =>
                      prev === 'pantry' ? 'none' : 'pantry'
                    )
                  }
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-control-sm px-2 text-[13px] font-semibold tabular-nums transition sm:min-h-[36px] ${
                    openPopover === 'pantry'
                      ? 'bg-olive-soft text-olive-deep'
                      : isPantryModified
                        ? 'bg-warning-soft text-warning'
                        : 'text-ink hover:bg-canvas'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Utensils
                      className="h-4 w-4 shrink-0 text-olive"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {pantryItems.length === 0
                        ? pantryStatus === 'loading'
                          ? 'Gia vị cơ bản…'
                          : 'Gia vị: trống'
                        : !isPantryModified
                          ? `Đang tính sẵn ${availablePantryCount} gia vị`
                          : `Gia vị (${availablePantryCount}/${totalPantryCount})`}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                      openPopover === 'pantry' ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {openPopover === 'pantry' && (
                  <div
                    data-testid="studio-pantry-popover"
                    className="mt-1.5 rounded-control bg-canvas/85 p-2.5"
                  >
                    <PantryToggleBar
                      compact
                      isLoading={pantryStatus === 'loading'}
                      pantryItems={pantryItems}
                      excludedPantryIds={excludedPantryIds}
                      onTogglePantryItem={handleTogglePantryItem}
                      onResetPantryDefault={handleResetPantryDefault}
                    />
                  </div>
                )}
              </div>

              {/* 2. Thời gian nấu */}
              <div className="py-1">
                <button
                  ref={timeTriggerRef}
                  type="button"
                  data-testid="studio-time-trigger"
                  aria-expanded={openPopover === 'time'}
                  title="Chọn thời gian bạn có và cách áp dụng: ưu tiên hoặc chỉ hiện món không vượt quá thời gian đó"
                  onClick={() =>
                    setOpenPopover((prev) =>
                      prev === 'time' ? 'none' : 'time'
                    )
                  }
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-control-sm px-2 text-[13px] font-semibold tabular-nums transition sm:min-h-[36px] ${
                    openPopover === 'time' || isTimeActive
                      ? 'bg-primary-soft text-primary-hover'
                      : 'text-ink hover:bg-canvas'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {isTimeActive
                        ? `Thời gian: ${timeLimitMode === 'limit' ? 'Tối đa' : 'Ưu tiên'} ${activeDesiredMinutes}p`
                        : 'Thời gian nấu'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                      openPopover === 'time' ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {openPopover === 'time' && (
                  <div
                    data-testid="studio-time-popover"
                    className="mt-1.5 rounded-control bg-canvas/85 p-2.5"
                  >
                    <DesiredTimeSelector
                      desiredMinutes={activeDesiredMinutes}
                      onDesiredMinutesChange={(minutes) => {
                        setActiveDesiredMinutes(minutes);
                      }}
                      testIdPrefix="desired-time-preset"
                      activeTone="saffron"
                      compact
                      hideHelper
                      explainStrictMode={Boolean(onTimeLimitModeChange)}
                    />
                    {timeModeControls}
                  </div>
                )}
              </div>

              {/* 3. Hồ sơ dị ứng */}
              {onOpenPreferences && (
                <div className="pt-1">
                  <button
                    type="button"
                    data-testid="studio-allergy-trigger"
                    aria-label="Thiết lập thực phẩm cần tránh trong Hồ sơ"
                    onClick={onOpenPreferences}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-control-sm px-2 text-[13px] font-semibold transition sm:min-h-[36px] ${
                      hasAllergies
                        ? 'bg-danger-soft text-danger'
                        : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <ShieldCheck
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {hasAllergies
                          ? `Đang lọc trừ ${allergicCount} thực phẩm dị ứng`
                          : 'Thiết lập thực phẩm dị ứng'}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-[12px] opacity-75">
                      →
                    </span>
                  </button>
                </div>
              )}
            </div>
        </section>
        {visionModalNode}
      </>
    );
  }

  /* =========================================================================
     CHẾ ĐỘ ĐỘC LẬP (GIỮ TƯƠNG THÍCH HỢP ĐỒNG KIỂM THỬ INGREDIENTKITCHENVIEW)
     ========================================================================= */
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
        {catalogNotice}
        <IngredientSearchBox
          selectedIngredients={selectedIngredients}
          onAddIngredient={handleAddIngredient}
          onDropdownOpenChange={setIsDropdownOpen}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          {popularItems.map((item) => {
            const isSelected = selectedIdSet.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={
                  isDropdownOpen
                    ? `category-chip-${item.slug}`
                    : `suggestion-item-${item.slug}`
                }
                aria-pressed={isSelected}
                onClick={() => handleToggleIngredient(item)}
                className={`inline-flex min-h-[42px] items-center rounded-chip border px-3.5 py-1.5 text-[13.5px] font-medium transition ${
                  isSelected
                    ? 'border-olive-border bg-olive-soft font-semibold text-olive-strong'
                    : 'border-border bg-canvas text-ink hover:border-primary'
                }`}
              >
                {item.name_vi}
              </button>
            );
          })}
        </div>

        <hr className="my-5 border-t border-border" />

        <SelectedIngredientsList
          selectedIngredients={selectedIngredients}
          onRemoveIngredient={handleRemoveIngredient}
          onClearAll={handleClearAllIngredients}
          mainIngredientIds={activeMainIds}
          onToggleMainIngredient={handleToggleMainIngredient}
        />

        <hr className="my-5 border-t border-border" />

        <PantryToggleBar
          pantryItems={pantryItems}
          excludedPantryIds={excludedPantryIds}
          onTogglePantryItem={handleTogglePantryItem}
          onResetPantryDefault={handleResetPantryDefault}
        />

        <hr className="my-5 border-t border-border" />

        <DesiredTimeSelector
          desiredMinutes={activeDesiredMinutes}
          onDesiredMinutesChange={setActiveDesiredMinutes}
          testIdPrefix="desired-time-preset"
          activeTone="saffron"
          compact
        />

        <div className="mt-5">
          <button
            type="button"
            data-testid="recommend-submit-btn"
            disabled={!canRecommend}
            onClick={handleRecommendClick}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-control bg-primary px-6 py-2.5 text-[14.5px] font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
          >
            Gợi ý món ăn
            {canRecommend
              ? ` (${currentDraftPayload.ingredient_ids.length} nguyên liệu)`
              : ''}
          </button>

          {!canRecommend && (
            <p
              data-testid="recommend-disabled-hint"
              className="mt-2 text-center text-[13px] text-muted"
            >
              Chọn ít nhất 1 nguyên liệu đang có để nhận gợi ý món ăn.
            </p>
          )}

          {submittedPayload && (
            <p
              data-testid="recommend-payload-preview"
              className="mt-2 text-center text-[13px] font-semibold text-primary"
            >
              Đã sẵn sàng tìm món từ {submittedPayload.ingredient_ids.length}{' '}
              nguyên liệu đã chọn
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
