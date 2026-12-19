import React, { lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  listPantryIngredients,
  searchMainIngredients,
} from '../../shared/api/ingredientsApi';
import type {
  Ingredient,
  RecommendDraftPayload,
} from '../../shared/api/types';
import { InlineAlert } from '../../shared/ui';
import { FeatureBoundary } from '../../shared/ui/FeatureBoundary';
import {
  mergeBasketItems,
  type KitchenUndoEntry,
  type MergeIngredientsResult,
} from '../../shared/utils/useKitchenDraft';
import {
  DynamicBasketIsland,
  DynamicIslandView,
  IslandLivePulse,
} from './components/DynamicBasketIsland';
import { IngredientGallery } from './components/IngredientGallery';
import { createFlyToBasketController } from './utils/flyToBasket';
import type { KitchenResultsSummaryMeta } from './utils/kitchenBasketHelpers';

const VisionScanPanel = lazy(() =>
  import('../vision/VisionScanPanel').then((module) => ({
    default: module.VisionScanPanel,
  }))
);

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
  /** Maintained for prop compatibility with existing callers; kitchen now uses unified dynamic basket UX. */
  studioMode?: boolean;
  studioSearchEnabled?: boolean;
  showResults?: boolean;
  onBackToSelection?: () => void;
  resultsNode?: React.ReactNode;
  currentDraftKey?: string;
  resultsMeta?: KitchenResultsSummaryMeta | null;
  timeLimitMode?: 'prefer' | 'limit';
  onTimeLimitModeChange?: (mode: 'prefer' | 'limit') => void;
  allergicCount?: number;
  onOpenPreferences?: () => void;
  openCameraRequest?: boolean;
  onCameraRequestHandled?: () => void;
  openOptionsRequest?: number;
  sharedMainIngredients?: Ingredient[];
  sharedCatalogMainTotal?: number;
  sharedPantryIngredients?: Ingredient[];
  sharedPantryStatus?: 'loading' | 'ready' | 'error';
  sharedCatalogError?: boolean;
  onRetrySharedCatalog?: () => void;
  undoEntry?: KitchenUndoEntry | null;
  onUndoRemoval?: () => void;
  onDismissUndo?: () => void;
  onRemoveWithUndo?: (ingredientId: string) => Ingredient | null;
  onClearWithUndo?: () => number;
  onMergeIngredients?: (
    candidates: Ingredient[],
    opts?: { nextScanId?: string | null }
  ) => MergeIngredientsResult;
  onMergeStarterSlugs?: (
    slugs: string[],
    onMerged?: (result: MergeIngredientsResult) => void
  ) => void;
}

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
  showResults = false,
  onBackToSelection,
  resultsNode,
  currentDraftKey = '',
  resultsMeta = null,
  allergicCount = 0,
  onOpenPreferences,
  openCameraRequest = false,
  onCameraRequestHandled,
  openOptionsRequest = 0,
  sharedMainIngredients,
  sharedCatalogMainTotal,
  sharedPantryIngredients,
  sharedPantryStatus,
  sharedCatalogError,
  onRetrySharedCatalog,
  undoEntry: controlledUndoEntry,
  onUndoRemoval: controlledUndoRemoval,
  onDismissUndo,
  onRemoveWithUndo,
  onClearWithUndo,
  onMergeIngredients,
  onMergeStarterSlugs,
}) => {
  const hasSharedCatalog =
    sharedMainIngredients !== undefined && sharedPantryIngredients !== undefined;

  const dockRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const flyControllerRef = useRef(createFlyToBasketController());

  const [localCatalogIngredients, setLocalCatalogIngredients] = useState<
    Ingredient[]
  >([]);
  const [localCatalogMainTotal, setLocalCatalogMainTotal] = useState<number>(0);
  const [localPantryItems, setLocalPantryItems] = useState<Ingredient[]>([]);
  const [localPantryStatus, setLocalPantryStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [localCatalogError, setLocalCatalogError] = useState(false);
  const [catalogRetryTick, setCatalogRetryTick] = useState(0);

  const [internalMainIds, setInternalMainIds] = useState<string[]>([]);
  const [internalDesiredMinutes, setInternalDesiredMinutes] = useState<
    number | null
  >(null);
  const [internalScanId, setInternalScanId] = useState<string | null>(null);
  const [internalUndoEntry, setInternalUndoEntry] =
    useState<KitchenUndoEntry | null>(null);
  const internalUndoTimerRef = useRef<number | null>(null);

  const [islandView, setIslandView] = useState<DynamicIslandView>('compact');
  const [canReturnToBasket, setCanReturnToBasket] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [livePulse, setLivePulse] = useState<IslandLivePulse | null>(null);
  const [undoVersion, setUndoVersion] = useState(0);
  const livePulseTimerRef = useRef<number | null>(null);

  const catalogIngredients = hasSharedCatalog
    ? sharedMainIngredients
    : localCatalogIngredients;
  const catalogMainTotal = hasSharedCatalog
    ? (sharedCatalogMainTotal ?? sharedMainIngredients.length)
    : localCatalogMainTotal;
  const pantryItems = hasSharedCatalog
    ? sharedPantryIngredients
    : localPantryItems;
  const pantryStatus = hasSharedCatalog
    ? (sharedPantryStatus ?? 'ready')
    : localPantryStatus;
  const catalogError = hasSharedCatalog
    ? Boolean(sharedCatalogError)
    : localCatalogError;

  const activeMainIds = controlledMainIds ?? internalMainIds;
  const activeDesiredMinutes =
    controlledDesiredMinutes !== undefined
      ? controlledDesiredMinutes
      : internalDesiredMinutes;
  const activeScanId =
    controlledScanId !== undefined ? controlledScanId : internalScanId;
  const activeUndoEntry =
    controlledUndoEntry !== undefined ? controlledUndoEntry : internalUndoEntry;

  const latestSelectedRef = useRef(selectedIngredients);
  latestSelectedRef.current = selectedIngredients;
  const latestMainIdsRef = useRef(activeMainIds);
  latestMainIdsRef.current = activeMainIds;

  const setActiveMainIds = useCallback(
    (nextIds: string[]) => {
      if (onMainIngredientIdsChange) {
        onMainIngredientIdsChange(nextIds);
      } else {
        setInternalMainIds(nextIds);
      }
    },
    [onMainIngredientIdsChange]
  );

  const setActiveDesiredMinutes = useCallback(
    (minutes: number | null) => {
      if (onDesiredMinutesChange) {
        onDesiredMinutesChange(minutes);
      } else {
        setInternalDesiredMinutes(minutes);
      }
    },
    [onDesiredMinutesChange]
  );

  const setActiveScanId = useCallback(
    (nextScanId: string | null) => {
      if (onScanIdChange) {
        onScanIdChange(nextScanId);
      } else {
        setInternalScanId(nextScanId);
      }
    },
    [onScanIdChange]
  );

  const clearLivePulse = useCallback(() => {
    if (livePulseTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(livePulseTimerRef.current);
      livePulseTimerRef.current = null;
    }
    setLivePulse(null);
  }, []);

  const triggerLivePulse = useCallback(
    (message: string, highlightIngredient?: Ingredient) => {
      if (livePulseTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(livePulseTimerRef.current);
      }
      setLivePulse((prev) => ({
        version: (prev?.version ?? 0) + 1,
        message,
        highlightIngredient,
      }));
      if (typeof window !== 'undefined') {
        livePulseTimerRef.current = window.setTimeout(() => {
          setLivePulse(null);
          livePulseTimerRef.current = null;
        }, 2200);
      }
    },
    []
  );

  const handleChangeIslandView = useCallback(
    (next: DynamicIslandView, fromBasket = false) => {
      if (next === 'compact') {
        setCanReturnToBasket(false);
      } else {
        setIsCameraOpen(false);
        setCanReturnToBasket(fromBasket);
      }
      setIslandView(next);
    },
    []
  );

  const handleOpenCamera = useCallback(() => {
    setIslandView('compact');
    setCanReturnToBasket(false);
    setIsCameraOpen(true);
  }, []);

  // Cancel any in-flight flying animations and timers on unmount.
  useEffect(() => {
    const controller = flyControllerRef.current;
    return () => {
      controller.cancelAll();
      if (internalUndoTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(internalUndoTimerRef.current);
      }
      if (livePulseTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(livePulseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (showResults) {
      flyControllerRef.current.cancelAll();
    }
  }, [showResults]);

  useEffect(() => {
    if (!openCameraRequest) return;
    handleOpenCamera();
    onCameraRequestHandled?.();
  }, [openCameraRequest, handleOpenCamera, onCameraRequestHandled]);

  const prevOptionsRequestRef = useRef(openOptionsRequest);
  useEffect(() => {
    if (openOptionsRequest > prevOptionsRequestRef.current) {
      handleChangeIslandView('expanded-options', false);
    }
    prevOptionsRequestRef.current = openOptionsRequest;
  }, [openOptionsRequest, handleChangeIslandView]);

  // Keyboard "/" focuses the gallery ingredient search bar when no modal/input is active.
  useEffect(() => {
    if (showResults || islandView !== 'compact' || isCameraOpen) return;
    const onKeySlash = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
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
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeySlash);
    return () => window.removeEventListener('keydown', onKeySlash);
  }, [showResults, islandView, isCameraOpen]);

  // Standalone catalog loader (used only when rendered directly without App's shared draft).
  useEffect(() => {
    if (hasSharedCatalog) return;
    let isCancelled = false;
    const controller = new AbortController();
    setLocalPantryStatus('loading');
    setLocalCatalogError(false);

    listPantryIngredients(controller.signal)
      .then((res) => {
        if (isCancelled) return;
        setLocalPantryItems(
          res.items.filter(
            (item) => item.category === 'pantry' && item.is_active
          )
        );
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
        setLocalCatalogIngredients(
          res.items.filter(
            (item) => item.category !== 'pantry' && item.is_active
          )
        );
        setLocalCatalogMainTotal(res.total);
      })
      .catch(() => {
        if (!isCancelled) setLocalCatalogError(true);
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [hasSharedCatalog, catalogRetryTick]);

  const scheduleInternalUndo = useCallback((entry: KitchenUndoEntry) => {
    if (internalUndoTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(internalUndoTimerRef.current);
    }
    setInternalUndoEntry(entry);
    if (typeof window !== 'undefined') {
      internalUndoTimerRef.current = window.setTimeout(() => {
        setInternalUndoEntry(null);
        internalUndoTimerRef.current = null;
      }, 5000);
    }
  }, []);

  const performMergeIngredients = useCallback(
    (
      candidates: Ingredient[],
      opts?: { nextScanId?: string | null }
    ): MergeIngredientsResult => {
      if (onMergeIngredients) {
        return onMergeIngredients(candidates, opts);
      }

      const current = latestSelectedRef.current;
      const pantryIdSet = new Set(pantryItems.map((item) => item.id));
      const { added, merged, skippedCount, matchesScanOnly } =
        mergeBasketItems(current, candidates, pantryIdSet);
      if (added.length > 0) {
        latestSelectedRef.current = merged;
        onSelectedIngredientsChange(merged);
      }

      if (opts && 'nextScanId' in opts) {
        setActiveScanId(matchesScanOnly ? (opts.nextScanId ?? null) : null);
      } else if (added.length > 0) {
        setActiveScanId(null);
      }

      return { added, skippedCount, merged };
    },
    [
      onMergeIngredients,
      pantryItems,
      onSelectedIngredientsChange,
      setActiveScanId,
    ]
  );

  const performRemoveWithUndo = useCallback(
    (ingredientId: string): Ingredient | null => {
      if (onRemoveWithUndo) {
        return onRemoveWithUndo(ingredientId);
      }
      const current = latestSelectedRef.current;
      const idx = current.findIndex((item) => item.id === ingredientId);
      if (idx === -1) return null;
      const removed = current[idx];
      const wasMain = latestMainIdsRef.current.includes(ingredientId);
      const nextItems = current.filter((item) => item.id !== ingredientId);
      const nextMains = latestMainIdsRef.current.filter(
        (id) => id !== ingredientId
      );
      latestSelectedRef.current = nextItems;
      latestMainIdsRef.current = nextMains;
      onSelectedIngredientsChange(nextItems);
      setActiveMainIds(nextMains);
      setActiveScanId(null);
      scheduleInternalUndo({
        kind: 'single',
        item: removed,
        originalIndex: idx,
        wasMain,
        label: `Đã xóa ${removed.name_vi}`,
      });
      return removed;
    },
    [
      onRemoveWithUndo,
      onSelectedIngredientsChange,
      setActiveMainIds,
      setActiveScanId,
      scheduleInternalUndo,
    ]
  );

  const performClearWithUndo = useCallback((): number => {
    if (onClearWithUndo) {
      return onClearWithUndo();
    }
    const current = latestSelectedRef.current;
    if (current.length === 0) return 0;
    scheduleInternalUndo({
      kind: 'clear',
      items: [...current],
      mainIds: [...latestMainIdsRef.current],
      label: `Đã xóa ${current.length} nguyên liệu khỏi giỏ bếp.`,
    });
    latestSelectedRef.current = [];
    latestMainIdsRef.current = [];
    onSelectedIngredientsChange([]);
    setActiveMainIds([]);
    setActiveScanId(null);
    return current.length;
  }, [
    onClearWithUndo,
    onSelectedIngredientsChange,
    setActiveMainIds,
    setActiveScanId,
    scheduleInternalUndo,
  ]);

  const handleDismissUndo = useCallback(() => {
    if (onDismissUndo) {
      onDismissUndo();
      return;
    }
    if (internalUndoTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(internalUndoTimerRef.current);
      internalUndoTimerRef.current = null;
    }
    setInternalUndoEntry(null);
  }, [onDismissUndo]);

  const handleUndo = useCallback(() => {
    if (controlledUndoRemoval) {
      controlledUndoRemoval();
      clearLivePulse();
      return;
    }
    if (!internalUndoEntry) return;
    const entry = internalUndoEntry;
    if (internalUndoTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(internalUndoTimerRef.current);
      internalUndoTimerRef.current = null;
    }
    setInternalUndoEntry(null);
    clearLivePulse();

    const current = latestSelectedRef.current;
    const currentMains = latestMainIdsRef.current;

    if (entry.kind === 'single') {
      const exists = current.some((item) => item.id === entry.item.id);
      const pos = Math.min(entry.originalIndex, current.length);
      const nextItems = exists
        ? current
        : [...current.slice(0, pos), entry.item, ...current.slice(pos)];
      const nextMains =
        entry.wasMain && !currentMains.includes(entry.item.id)
          ? [...currentMains, entry.item.id]
          : currentMains;
      latestSelectedRef.current = nextItems;
      latestMainIdsRef.current = nextMains;
      onSelectedIngredientsChange(nextItems);
      setActiveMainIds(nextMains);
      return;
    }

    const byId = new Map<string, Ingredient>();
    for (const item of entry.items) byId.set(item.id, item);
    for (const item of current) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    const nextItems = Array.from(byId.values());
    const nextMains = Array.from(
      new Set([...entry.mainIds, ...currentMains])
    ).filter((id) => byId.has(id));
    latestSelectedRef.current = nextItems;
    latestMainIdsRef.current = nextMains;
    onSelectedIngredientsChange(nextItems);
    setActiveMainIds(nextMains);
  }, [
    controlledUndoRemoval,
    internalUndoEntry,
    clearLivePulse,
    onSelectedIngredientsChange,
    setActiveMainIds,
  ]);

  const formatMergeMessage = (
    added: Ingredient[],
    skippedCount: number
  ): string => {
    if (added.length === 0) {
      return skippedCount > 0
        ? 'Tất cả nguyên liệu này đã có sẵn trong giỏ.'
        : 'Chưa có nguyên liệu mới được thêm.';
    }
    const base =
      added.length === 1
        ? `Đã thêm ${added[0].name_vi}`
        : `Đã thêm ${added.length} nguyên liệu`;
    return skippedCount > 0
      ? `${base} · Bỏ qua ${skippedCount} mục trùng`
      : base;
  };

  const handleToggleIngredient = (
    candidate: Ingredient,
    sourceRect: DOMRect | null
  ) => {
    if (!candidate.is_active || candidate.category === 'pantry') return;
    const isAlreadySelected = latestSelectedRef.current.some(
      (item) => item.id === candidate.id
    );

    if (isAlreadySelected) {
      const removed = performRemoveWithUndo(candidate.id);
      if (removed) {
        clearLivePulse();
        setUndoVersion((v) => v + 1);
      }
      return;
    }

    const result = performMergeIngredients([candidate]);
    if (result.added.length > 0) {
      flyControllerRef.current.fly(result.added, sourceRect, dockRef.current);
    } else {
      triggerLivePulse('Nguyên liệu đã có trong giỏ.');
    }
  };

  const handleRemoveFromBasket = (ingredientId: string) => {
    const removed = performRemoveWithUndo(ingredientId);
    if (removed) {
      clearLivePulse();
      setUndoVersion((v) => v + 1);
    }
  };

  const handleConfirmClearAll = () => {
    const removedCount = performClearWithUndo();
    if (removedCount > 0) {
      clearLivePulse();
      setUndoVersion((v) => v + 1);
    }
    handleChangeIslandView('compact', false);
  };

  const handleToggleMain = (ingredientId: string) => {
    const current = latestMainIdsRef.current;
    const next = current.includes(ingredientId)
      ? current.filter((id) => id !== ingredientId)
      : [...current, ingredientId];
    latestMainIdsRef.current = next;
    setActiveMainIds(next);
  };

  const handleTogglePantryItem = (pantryId: string) => {
    const exists = excludedPantryIds.includes(pantryId);
    const updated = exists
      ? excludedPantryIds.filter((id) => id !== pantryId)
      : [...excludedPantryIds, pantryId];
    onExcludedPantryIdsChange(updated);
  };

  const handleResetPantryDefault = () => {
    onExcludedPantryIdsChange([]);
  };

  const handleSelectStarterCombo = (
    slugs: string[],
    sourceRect: DOMRect | null
  ) => {
    handleChangeIslandView('compact', false);

    if (onMergeStarterSlugs) {
      onMergeStarterSlugs(slugs, (result) => {
        if (result.added.length > 0) {
          flyControllerRef.current.fly(result.added, sourceRect, dockRef.current);
        }
        triggerLivePulse(
          formatMergeMessage(result.added, result.skippedCount),
          result.added[0]
        );
      });
      return;
    }

    const bySlug = new Map(
      catalogIngredients.map((item) => [item.slug, item] as const)
    );
    const matched = slugs
      .map((slug) => bySlug.get(slug))
      .filter((item): item is Ingredient => Boolean(item));
    const result = performMergeIngredients(matched);
    if (result.added.length > 0) {
      flyControllerRef.current.fly(result.added, sourceRect, dockRef.current);
    }
    triggerLivePulse(
      formatMergeMessage(result.added, result.skippedCount),
      result.added[0]
    );
  };

  const handleConfirmHitlIngredients = (
    confirmedIngredients: Ingredient[],
    nextScanId: string | null
  ) => {
    const result = performMergeIngredients(confirmedIngredients, {
      nextScanId,
    });
    setIsCameraOpen(false);
    handleChangeIslandView('compact', false);
    if (result.added.length > 0) {
      flyControllerRef.current.fly(result.added, null, dockRef.current);
    }
    triggerLivePulse(
      formatMergeMessage(result.added, result.skippedCount),
      result.added[0]
    );
  };

  const handleFallbackToManual = () => {
    setIsCameraOpen(false);
    handleChangeIslandView('compact', false);
    if (showResults && onBackToSelection) {
      onBackToSelection();
    }
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
  };

  const handleFindRecipes = () => {
    const currentSelected = latestSelectedRef.current;
    const canRecommend = currentSelected.some(
      (item) => item.category !== 'pantry' && item.is_active
    );
    if (!canRecommend) return;

    const selectedIds = new Set(currentSelected.map((item) => item.id));
    const validMainIds = latestMainIdsRef.current.filter((id) =>
      selectedIds.has(id)
    );
    const desiredHours =
      typeof activeDesiredMinutes === 'number' && activeDesiredMinutes > 0
        ? Math.round((activeDesiredMinutes / 60) * 10000) / 10000
        : undefined;

    const payload: RecommendDraftPayload = {
      ingredient_ids: currentSelected.map((item) => item.id),
      excluded_pantry_ids: excludedPantryIds,
      ...(validMainIds.length > 0 ? { main_ingredient_ids: validMainIds } : {}),
      ...(desiredHours !== undefined ? { desired_hours: desiredHours } : {}),
      ...(activeScanId ? { scan_id: activeScanId } : {}),
    };

    handleChangeIslandView('compact', false);
    onTriggerRecommend?.(payload);
  };

  const handleChooseMore = () => {
    handleChangeIslandView('compact', false);
    if (showResults) {
      onBackToSelection?.();
    }
  };

  const hasActiveCookOptions =
    excludedPantryIds.length > 0 || activeDesiredMinutes !== null;
  const isShowingResults = Boolean(
    showResults && selectedIngredients.length > 0 && resultsNode
  );

  return (
    <div
      data-testid="kitchen-dynamic-workspace"
      className="min-w-0 space-y-5"
    >
      {!hasSharedCatalog && catalogError && (
        <InlineAlert
          tone="warning"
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
          Chưa tải đủ danh mục nguyên liệu hoặc gia vị. Các lựa chọn đã có vẫn
          được giữ nguyên.
        </InlineAlert>
      )}

      {isShowingResults ? (
        <div
          id="live-recommendations-panel"
          role="region"
          aria-label="Kết quả tìm món"
          tabIndex={-1}
          className="min-w-0"
        >
          {resultsNode}
        </div>
      ) : (
        <>
          <IngredientGallery
            onOpenCamera={handleOpenCamera}
            onOpenStarterCombos={() => handleChangeIslandView('expanded-starters', false)}
            onSelectStarter={handleSelectStarterCombo}
            catalogIngredients={catalogIngredients}
            pantryIngredients={pantryItems}
            catalogMainTotal={catalogMainTotal}
            selectedIngredients={selectedIngredients}
            desiredMinutes={activeDesiredMinutes}
            hasActiveCookOptions={hasActiveCookOptions}
            onToggleIngredient={handleToggleIngredient}
            onOpenCookOptions={() =>
              handleChangeIslandView('expanded-options', false)
            }
            searchInputRef={searchInputRef}
          />
        </>
      )}

      <DynamicBasketIsland
        dockRef={dockRef}
        view={islandView}
        canReturnToBasket={canReturnToBasket}
        onChangeView={handleChangeIslandView}
        selectedIngredients={selectedIngredients}
        mainIngredientIds={activeMainIds}
        pantryItems={pantryItems}
        pantryStatus={pantryStatus}
        onRetryPantry={hasSharedCatalog ? onRetrySharedCatalog : () => setCatalogRetryTick(n => n + 1)}
        excludedPantryIds={excludedPantryIds}
        desiredMinutes={activeDesiredMinutes}
        allergicCount={allergicCount}
        currentDraftKey={currentDraftKey}
        resultsMeta={resultsMeta}
        showResults={isShowingResults}
        livePulse={livePulse}
        onDismissLivePulse={clearLivePulse}
        undoEntry={activeUndoEntry}
        undoVersion={undoVersion}
        onUndo={handleUndo}
        onDismissUndo={handleDismissUndo}
        onToggleMain={handleToggleMain}
        onRemoveIngredient={handleRemoveFromBasket}
        onConfirmClearAll={handleConfirmClearAll}
        onTogglePantryItem={handleTogglePantryItem}
        onResetPantryDefault={handleResetPantryDefault}
        onDesiredMinutesChange={setActiveDesiredMinutes}
        onSelectStarterCombo={handleSelectStarterCombo}
        onOpenCamera={handleOpenCamera}
        onOpenPreferences={onOpenPreferences}
        onFindRecipes={handleFindRecipes}
        onBackToSelection={handleChooseMore}
      />

      {isCameraOpen && (
        <FeatureBoundary resetKey="scan" onBack={handleFallbackToManual}>
          <VisionScanPanel
            catalogIngredients={catalogIngredients}
            pantryIngredientIds={pantryItems.map((item) => item.id)}
            onConfirmHitlIngredients={handleConfirmHitlIngredients}
            onFallbackToManual={handleFallbackToManual}
            onClose={() => setIsCameraOpen(false)}
          />
        </FeatureBoundary>
      )}
    </div>
  );
};
