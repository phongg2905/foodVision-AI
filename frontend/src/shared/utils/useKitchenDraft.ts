import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  listPantryIngredients,
  searchMainIngredients,
} from '../api/ingredientsApi';
import { Ingredient } from '../api/types';

interface KitchenSelection {
  selectedIngredients: Ingredient[];
  mainIngredientIds: string[];
}

interface KitchenDraftStorage extends Partial<KitchenSelection> {
  ownerId?: string | null;
  excludedPantryIds?: string[];
  desiredMinutes?: number | null;
  timeLimitMode?: 'prefer' | 'limit';
}

export interface MergeIngredientsResult {
  added: Ingredient[];
  skippedCount: number;
  merged: Ingredient[];
}

export function mergeBasketItems(
  current: Ingredient[],
  candidates: Ingredient[],
  pantryIds: ReadonlySet<string>
) {
  const unique = new Map(
    candidates
      .filter(item => item.is_active && item.category !== 'pantry' && !pantryIds.has(item.id))
      .map(item => [item.id, item] as const)
  );
  const selected = new Set(current.map(item => item.id));
  const added = [...unique.values()].filter(item => !selected.has(item.id));
  const merged = added.length ? [...current, ...added] : current;
  return {
    added, merged, skippedCount: unique.size - added.length,
    matchesScanOnly: merged.length > 0 && merged.every(item => unique.has(item.id)),
  };
}

export type KitchenUndoEntry =
  | {
      kind: 'single';
      item: Ingredient;
      originalIndex: number;
      wasMain: boolean;
      label: string;
    }
  | {
      kind: 'clear';
      items: Ingredient[];
      mainIds: string[];
      label: string;
    };

const KITCHEN_DRAFT_STORAGE_KEY = 'foodvision_kitchen_draft_v1';
const CATALOG_PAGE_LIMIT = 50;
const CATALOG_MAX_PAGES = 10;

const STARTER_SLUG_FALLBACKS: Record<string, string[]> = {
  'thit-heo': ['thit-ba-chi', 'thit-heo-song'],
  'uc-ga': ['thit-ga-song'],
  'tom-tuoi': ['tom'],
  bap: ['bap-ngot'],
  'hat-tieu': ['tieu-xay'],
};

function resolveIngredientBySlug(
  slug: string,
  bySlug: Map<string, Ingredient>
): Ingredient | undefined {
  const direct = bySlug.get(slug);
  if (direct) return direct;
  const aliases = STARTER_SLUG_FALLBACKS[slug] ?? [];
  for (const alt of aliases) {
    const found = bySlug.get(alt);
    if (found) return found;
  }
  return undefined;
}

function loadKitchenDraft(expectedOwnerId?: string | null): KitchenDraftStorage {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage?.getItem(KITCHEN_DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as KitchenDraftStorage;
    // Prevent cross-account draft leakage when reloading under a different signed-in user.
    if (
      parsed.ownerId &&
      expectedOwnerId !== undefined &&
      parsed.ownerId !== expectedOwnerId
    ) {
      return {};
    }
    return {
      ownerId: parsed.ownerId ?? null,
      timeLimitMode: parsed.timeLimitMode === 'limit' ? 'limit' : 'prefer',
      selectedIngredients: Array.isArray(parsed.selectedIngredients)
        ? parsed.selectedIngredients
        : [],
      excludedPantryIds: Array.isArray(parsed.excludedPantryIds)
        ? parsed.excludedPantryIds
        : [],
      mainIngredientIds: Array.isArray(parsed.mainIngredientIds)
        ? parsed.mainIngredientIds
        : [],
      desiredMinutes:
        typeof parsed.desiredMinutes === 'number' &&
        Number.isFinite(parsed.desiredMinutes) &&
        parsed.desiredMinutes >= 1 &&
        parsed.desiredMinutes <= 720
          ? Math.round(parsed.desiredMinutes)
          : null,
    };
  } catch {
    return {};
  }
}

async function fetchAllMainIngredients(
  signal?: AbortSignal
): Promise<{ items: Ingredient[]; total: number; isComplete: boolean }> {
  const firstPage = await searchMainIngredients('', CATALOG_PAGE_LIMIT, 0, signal);
  const byId = new Map<string, Ingredient>();
  for (const item of firstPage.items) {
    if (item.category !== 'pantry' && item.is_active) {
      byId.set(item.id, item);
    }
  }

  let fetchedCount = firstPage.items.length;
  let pageCount = 1;

  while (
    fetchedCount < firstPage.total &&
    firstPage.items.length >= CATALOG_PAGE_LIMIT &&
    pageCount < CATALOG_MAX_PAGES
  ) {
    if (signal?.aborted) break;
    const nextPage = await searchMainIngredients(
      '',
      CATALOG_PAGE_LIMIT,
      fetchedCount,
      signal
    );
    if (nextPage.items.length === 0) break;
    let addedOnPage = 0;
    for (const item of nextPage.items) {
      if (item.category !== 'pantry' && item.is_active && !byId.has(item.id)) {
        byId.set(item.id, item);
        addedOnPage += 1;
      }
    }
    if (addedOnPage === 0) break;
    fetchedCount += nextPage.items.length;
    pageCount += 1;
  }

  const items = Array.from(byId.values());
  return {
    items,
    total: firstPage.total,
    isComplete: fetchedCount >= firstPage.total,
  };
}

export interface UseKitchenDraftOptions {
  /** Defer initial ingredient catalog fetch until a kitchen/personal route or session needs it. */
  enabled?: boolean;
  /** Authenticated owner ID used to prevent basket leakage across different accounts. */
  ownerId?: string | null;
}

export function useKitchenDraft(options: UseKitchenDraftOptions = {}) {
  const { enabled = true, ownerId } = options;
  const [initialDraft] = useState(() => loadKitchenDraft(ownerId));
  const hasRestoredDraft =
    (initialDraft.selectedIngredients?.length ?? 0) > 0 ||
    (initialDraft.excludedPantryIds?.length ?? 0) > 0;
  const [hasRequestedCatalog, setHasRequestedCatalog] = useState<boolean>(
    () => enabled || hasRestoredDraft
  );
  const [liveMainIngredients, setLiveMainIngredients] = useState<Ingredient[]>(
    []
  );
  const [catalogMainTotal, setCatalogMainTotal] = useState<number>(0);
  const [livePantryIngredients, setLivePantryIngredients] = useState<
    Ingredient[]
  >([]);
  const [pantryLoadStatus, setPantryLoadStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [catalogLoadError, setCatalogLoadError] = useState<boolean>(false);
  const [catalogRetryTick, setCatalogRetryTick] = useState<number>(0);

  const [{ selectedIngredients, mainIngredientIds }, setSelection] =
    useState<KitchenSelection>(() => ({
      selectedIngredients: initialDraft.selectedIngredients ?? [],
      mainIngredientIds: initialDraft.mainIngredientIds ?? [],
    }));
  const selectionRef = useRef<KitchenSelection>({
    selectedIngredients,
    mainIngredientIds,
  });
  selectionRef.current = { selectedIngredients, mainIngredientIds };

  const setSelectedIngredients = useCallback((ingredients: Ingredient[]) => {
    setSelection((current) => {
      const next = { ...current, selectedIngredients: ingredients };
      selectionRef.current = next;
      return next;
    });
  }, []);

  const setMainIngredientIds = useCallback((ids: string[]) => {
    setSelection((current) => {
      const next = { ...current, mainIngredientIds: ids };
      selectionRef.current = next;
      return next;
    });
  }, []);

  const [excludedPantryIds, setExcludedPantryIds] = useState<string[]>(
    () => initialDraft.excludedPantryIds ?? []
  );
  const [desiredMinutes, setDesiredMinutes] = useState<number | null>(
    () => initialDraft.desiredMinutes ?? null
  );
  const [timeLimitMode, setTimeLimitMode] = useState<'prefer' | 'limit'>(
    () => initialDraft.timeLimitMode ?? 'prefer'
  );
  const [openCameraRequest, setOpenCameraRequest] = useState(false);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [undoEntry, setUndoEntry] = useState<KitchenUndoEntry | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const previousOwnerRef = useRef<string | null>(
    ownerId ?? initialDraft.ownerId ?? null
  );

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const scheduleUndoEntry = useCallback(
    (entry: KitchenUndoEntry) => {
      clearUndoTimer();
      setUndoEntry(entry);
      if (typeof window !== 'undefined') {
        undoTimerRef.current = window.setTimeout(() => {
          setUndoEntry(null);
          undoTimerRef.current = null;
        }, 5000);
      }
    },
    [clearUndoTimer]
  );

  const dismissUndo = useCallback(() => {
    clearUndoTimer();
    setUndoEntry(null);
  }, [clearUndoTimer]);

  useEffect(() => () => clearUndoTimer(), [clearUndoTimer]);

  // Isolate basket draft when signing out from an authenticated account or switching users.
  // Guest -> first sign-in preserves the in-progress basket cleanly.
  useEffect(() => {
    if (ownerId === undefined) return;
    const prevOwner = previousOwnerRef.current;
    if (prevOwner && prevOwner !== ownerId) {
      const empty: KitchenSelection = {
        selectedIngredients: [],
        mainIngredientIds: [],
      };
      selectionRef.current = empty;
      setSelection(empty);
      setExcludedPantryIds([]);
      setDesiredMinutes(null);
      setTimeLimitMode('prefer');
      setActiveScanId(null);
      dismissUndo();
    }
    previousOwnerRef.current = ownerId;
  }, [ownerId, dismissUndo]);

  useEffect(() => {
    if (enabled && !hasRequestedCatalog) {
      setHasRequestedCatalog(true);
    }
  }, [enabled, hasRequestedCatalog]);

  useEffect(() => {
    if (!hasRequestedCatalog) return;
    let isCancelled = false;
    const controller = new AbortController();
    setPantryLoadStatus('loading');
    setCatalogLoadError(false);

    Promise.all([
      fetchAllMainIngredients(controller.signal)
        .then((res) => ({ ok: true as const, res }))
        .catch(() => ({ ok: false as const, res: null })),
      listPantryIngredients(controller.signal)
        .then((res) => ({ ok: true as const, res }))
        .catch(() => ({ ok: false as const, res: null })),
    ]).then(([mainResult, pantryResult]) => {
      if (isCancelled || controller.signal.aborted) return;

      if (!mainResult.ok || !pantryResult.ok) {
        setCatalogLoadError(true);
      }

      if (mainResult.ok) {
        const liveMain = mainResult.res.items;
        setLiveMainIngredients(liveMain);
        setCatalogMainTotal(mainResult.res.total);
        const isCompleteCatalog = mainResult.res.isComplete;

        const byId = new Map(liveMain.map((item) => [item.id, item] as const));
        const bySlug = new Map(
          liveMain.map((item) => [item.slug, item] as const)
        );
        setSelection((current) => {
          const selectedById = new Map<string, Ingredient>();
          const remappedIds = new Map<string, string>();

          for (const item of current.selectedIngredients) {
            // A partial catalog page cannot establish that an existing item was removed.
            const matched =
              byId.get(item.id) ??
              bySlug.get(item.slug) ??
              (isCompleteCatalog
                ? resolveIngredientBySlug(item.slug, bySlug)
                : item);
            if (!matched || !matched.is_active || matched.category === 'pantry')
              continue;
            selectedById.set(matched.id, matched);
            remappedIds.set(item.id, matched.id);
          }

          const next: KitchenSelection = {
            selectedIngredients: [...selectedById.values()],
            mainIngredientIds: [
              ...new Set(
                current.mainIngredientIds.map((id) => remappedIds.get(id) ?? id)
              ),
            ].filter((id) => selectedById.has(id)),
          };
          selectionRef.current = next;
          return next;
        });
      }

      if (pantryResult.ok && pantryResult.res) {
        const livePantry = pantryResult.res.items.filter(
          (item) => item.category === 'pantry' && item.is_active
        );
        setLivePantryIngredients(livePantry);
        setPantryLoadStatus('ready');

        const livePantryById = new Set(livePantry.map((item) => item.id));
        setExcludedPantryIds((prev) => {
          if (prev.length === 0) return prev;
          const uniqueMapped = Array.from(
            new Set(prev.filter((id) => livePantryById.has(id)))
          );
          if (
            uniqueMapped.length === prev.length &&
            uniqueMapped.every((id, idx) => id === prev[idx])
          ) {
            return prev;
          }
          return uniqueMapped;
        });
      } else {
        setPantryLoadStatus('error');
      }
    });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [hasRequestedCatalog, catalogRetryTick]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: KitchenDraftStorage = {
        ...(ownerId !== undefined ? { ownerId } : {}),
        selectedIngredients,
        excludedPantryIds,
        mainIngredientIds,
        desiredMinutes,
        timeLimitMode,
      };
      window.sessionStorage?.setItem(
        KITCHEN_DRAFT_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage
    }
  }, [
    ownerId,
    selectedIngredients,
    excludedPantryIds,
    mainIngredientIds,
    desiredMinutes,
    timeLimitMode,
  ]);

  const knownCatalogIngredients = useMemo(
    () =>
      Array.from(
        new Map(
          [
            ...liveMainIngredients,
            ...livePantryIngredients,
            ...selectedIngredients,
          ].map((item) => [item.id, item] as const)
        ).values()
      ),
    [liveMainIngredients, livePantryIngredients, selectedIngredients]
  );

  const pantryIdSet = useMemo(
    () => new Set(livePantryIngredients.map((item) => item.id)),
    [livePantryIngredients]
  );

  const mergeIngredients = useCallback(
    (
      candidates: Ingredient[],
      opts?: { nextScanId?: string | null }
    ): MergeIngredientsResult => {
      const current = selectionRef.current;
      const { added, merged, skippedCount, matchesScanOnly } =
        mergeBasketItems(current.selectedIngredients, candidates, pantryIdSet);

      if (added.length > 0) {
        const next: KitchenSelection = {
          selectedIngredients: merged,
          mainIngredientIds: current.mainIngredientIds,
        };
        selectionRef.current = next;
        setSelection(next);
      }

      if (opts && 'nextScanId' in opts) {
        setActiveScanId(matchesScanOnly ? (opts.nextScanId ?? null) : null);
      } else if (added.length > 0) {
        setActiveScanId(null);
      }

      return { added, skippedCount, merged };
    },
    [pantryIdSet]
  );

  const removeIngredientWithUndo = useCallback(
    (ingredientId: string): Ingredient | null => {
      const current = selectionRef.current;
      const index = current.selectedIngredients.findIndex(
        (item) => item.id === ingredientId
      );
      if (index === -1) return null;
      const removed = current.selectedIngredients[index];
      const wasMain = current.mainIngredientIds.includes(ingredientId);

      const next: KitchenSelection = {
        selectedIngredients: current.selectedIngredients.filter(
          (item) => item.id !== ingredientId
        ),
        mainIngredientIds: current.mainIngredientIds.filter(
          (id) => id !== ingredientId
        ),
      };
      selectionRef.current = next;
      setSelection(next);
      setActiveScanId(null);
      scheduleUndoEntry({
        kind: 'single',
        item: removed,
        originalIndex: index,
        wasMain,
        label: `Đã xóa ${removed.name_vi}`,
      });
      return removed;
    },
    [scheduleUndoEntry]
  );

  const clearAllWithUndo = useCallback((): number => {
    const current = selectionRef.current;
    const count = current.selectedIngredients.length;
    if (count === 0) return 0;

    scheduleUndoEntry({
      kind: 'clear',
      items: [...current.selectedIngredients],
      mainIds: [...current.mainIngredientIds],
      label: `Đã xóa ${count} nguyên liệu khỏi giỏ bếp.`,
    });

    const empty: KitchenSelection = {
      selectedIngredients: [],
      mainIngredientIds: [],
    };
    selectionRef.current = empty;
    setSelection(empty);
    setActiveScanId(null);
    return count;
  }, [scheduleUndoEntry]);

  const undoLastRemoval = useCallback(() => {
    if (!undoEntry) return;
    const entry = undoEntry;
    clearUndoTimer();
    setUndoEntry(null);

    setSelection((current) => {
      if (entry.kind === 'single') {
        const alreadyPresent = current.selectedIngredients.some(
          (item) => item.id === entry.item.id
        );
        const nextIngredients = alreadyPresent
          ? current.selectedIngredients
          : [
              ...current.selectedIngredients.slice(
                0,
                Math.min(entry.originalIndex, current.selectedIngredients.length)
              ),
              entry.item,
              ...current.selectedIngredients.slice(
                Math.min(entry.originalIndex, current.selectedIngredients.length)
              ),
            ];
        const nextMainIds =
          entry.wasMain && !current.mainIngredientIds.includes(entry.item.id)
            ? [...current.mainIngredientIds, entry.item.id]
            : current.mainIngredientIds;
        const next: KitchenSelection = {
          selectedIngredients: nextIngredients,
          mainIngredientIds: nextMainIds,
        };
        selectionRef.current = next;
        return next;
      }

      // Restore cleared basket in original order AND retain any interleaved newly added items/stars.
      const restoredById = new Map<string, Ingredient>();
      for (const item of entry.items) {
        restoredById.set(item.id, item);
      }
      for (const interleaved of current.selectedIngredients) {
        if (!restoredById.has(interleaved.id)) {
          restoredById.set(interleaved.id, interleaved);
        }
      }
      const nextMainIds = Array.from(
        new Set([...entry.mainIds, ...current.mainIngredientIds])
      ).filter((id) => restoredById.has(id));

      const next: KitchenSelection = {
        selectedIngredients: Array.from(restoredById.values()),
        mainIngredientIds: nextMainIds,
      };
      selectionRef.current = next;
      return next;
    });
  }, [undoEntry, clearUndoTimer]);

  // Share one in-flight catalog fetch across quick starter clicks.
  const starterFetch = useRef<ReturnType<typeof fetchAllMainIngredients> | null>(null);
  useEffect(() => () => { starterFetch.current = null; }, [ownerId]);

  const mergeStarterSlugs = useCallback(
    (slugs: string[], onMerged?: (result: MergeIngredientsResult) => void) => {
      const apply = (pool: Ingredient[]) => {
        const bySlug = new Map(pool.map(item => [item.slug, item] as const));
        const matched = slugs.map(slug => resolveIngredientBySlug(slug, bySlug))
          .filter((item): item is Ingredient => Boolean(item));
        if (!matched.length) {
          setCatalogLoadError(true);
          return;
        }
        const result = mergeIngredients(matched);
        onMerged?.(result);
      };
      if (liveMainIngredients.length) {
        apply(liveMainIngredients);
        return;
      }
      const pending = starterFetch.current ??= fetchAllMainIngredients();
      void pending.then(res => {
        if (starterFetch.current !== pending) return;
        setLiveMainIngredients(res.items);
        setCatalogMainTotal(res.total);
        apply(res.items);
      }).catch(() => {
        if (starterFetch.current === pending) setCatalogLoadError(true);
      }).finally(() => {
        if (starterFetch.current === pending) starterFetch.current = null;
      });
    },
    [liveMainIngredients, mergeIngredients]
  );

  const applyStarterSlugs = mergeStarterSlugs;

  const applyScanSession = useCallback(
    (ingredients: Ingredient[], scanId: string) => {
      const next: KitchenSelection = {
        selectedIngredients: ingredients,
        mainIngredientIds: ingredients[0] ? [ingredients[0].id] : [],
      };
      selectionRef.current = next;
      setSelection(next);
      setActiveScanId(scanId);
    },
    []
  );

  const syncExcludedPantryFromSpices = useCallback(
    (kitchenSpiceIds: string[]) => {
      const spiceSet = new Set(kitchenSpiceIds);
      const missingSpices = livePantryIngredients
        .filter((p) => p.is_active && !spiceSet.has(p.id))
        .map((p) => p.id);
      setExcludedPantryIds(missingSpices);
    },
    [livePantryIngredients]
  );

  return {
    liveMainIngredients,
    catalogMainTotal,
    livePantryIngredients,
    knownCatalogIngredients,
    pantryLoadStatus,
    catalogLoadError,
    retryCatalog: () => {
      setHasRequestedCatalog(true);
      setCatalogRetryTick((n) => n + 1);
    },
    selectedIngredients,
    setSelectedIngredients,
    excludedPantryIds,
    setExcludedPantryIds,
    mainIngredientIds,
    setMainIngredientIds,
    desiredMinutes,
    setDesiredMinutes,
    timeLimitMode,
    setTimeLimitMode,
    openCameraRequest,
    setOpenCameraRequest,
    activeScanId,
    setActiveScanId,
    undoEntry,
    dismissUndo,
    undoLastRemoval,
    removeIngredientWithUndo,
    clearAllWithUndo,
    mergeIngredients,
    applyStarterSlugs,
    mergeStarterSlugs,
    applyScanSession,
    syncExcludedPantryFromSpices,
  };
}
