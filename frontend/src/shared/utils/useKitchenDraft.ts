import { useCallback, useEffect, useMemo, useState } from 'react';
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
  excludedPantryIds?: string[];
  desiredMinutes?: number | null;
  timeLimitMode?: 'prefer' | 'limit';
}

const KITCHEN_DRAFT_STORAGE_KEY = 'foodvision_kitchen_draft_v1';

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

function loadKitchenDraft(): KitchenDraftStorage {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage?.getItem(KITCHEN_DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as KitchenDraftStorage;
    return {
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

export interface UseKitchenDraftOptions {
  /** Defer initial ingredient catalog fetch until a kitchen/personal route or session needs it. */
  enabled?: boolean;
}

export function useKitchenDraft(options: UseKitchenDraftOptions = {}) {
  const { enabled = true } = options;
  const [initialDraft] = useState(loadKitchenDraft);
  const hasRestoredDraft =
    (initialDraft.selectedIngredients?.length ?? 0) > 0 ||
    (initialDraft.excludedPantryIds?.length ?? 0) > 0;
  const [hasRequestedCatalog, setHasRequestedCatalog] = useState<boolean>(
    () => enabled || hasRestoredDraft
  );
  const [liveMainIngredients, setLiveMainIngredients] = useState<Ingredient[]>(
    []
  );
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
  const setSelectedIngredients = useCallback((ingredients: Ingredient[]) => {
    setSelection((current) => ({ ...current, selectedIngredients: ingredients }));
  }, []);
  const setMainIngredientIds = useCallback((ids: string[]) => {
    setSelection((current) => ({ ...current, mainIngredientIds: ids }));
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
      searchMainIngredients('', 50, 0, controller.signal)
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
        const liveMain = mainResult.res.items.filter(
          (item) => item.category !== 'pantry' && item.is_active
        );
        setLiveMainIngredients(liveMain);
        const isCompleteCatalog = mainResult.res.items.length >= mainResult.res.total;

        const byId = new Map(liveMain.map((item) => [item.id, item] as const));
        const bySlug = new Map(
          liveMain.map((item) => [item.slug, item] as const)
        );
        setSelection((current) => {
          const selectedById = new Map<string, Ingredient>();
          const remappedIds = new Map<string, string>();

          for (const item of current.selectedIngredients) {
            // A partial catalog page cannot establish that an existing item was removed.
            const matched = byId.get(item.id) ?? bySlug.get(item.slug) ??
              (isCompleteCatalog ? resolveIngredientBySlug(item.slug, bySlug) : item);
            if (!matched || !matched.is_active || matched.category === 'pantry') continue;
            selectedById.set(matched.id, matched);
            remappedIds.set(item.id, matched.id);
          }

          return {
            selectedIngredients: [...selectedById.values()],
            mainIngredientIds: [...new Set(current.mainIngredientIds.map(
              (id) => remappedIds.get(id) ?? id
            ))].filter((id) => selectedById.has(id)),
          };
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

  const applyMatchedStarterIngredients = useCallback(
    (slugs: string[], pool: Ingredient[], onApplied: () => void) => {
      const bySlug = new Map(pool.map((item) => [item.slug, item] as const));
      const matched = slugs
        .map((slug) => resolveIngredientBySlug(slug, bySlug))
        .filter((item): item is Ingredient => Boolean(item));
      if (matched.length === 0) return;

      const deduped = Array.from(
        new Map(matched.map((item) => [item.id, item] as const)).values()
      );
      setSelection({ selectedIngredients: deduped, mainIngredientIds: [deduped[0].id] });
      setActiveScanId(null);
      onApplied();
    },
    []
  );

  const applyStarterSlugs = useCallback(
    (slugs: string[], onApplied: () => void) => {
      if (liveMainIngredients.length > 0) {
        applyMatchedStarterIngredients(slugs, liveMainIngredients, onApplied);
        return;
      }
      void searchMainIngredients('', 50, 0)
        .then((res) => {
          const liveMain = res.items.filter(
            (item) => item.category !== 'pantry' && item.is_active
          );
          if (liveMain.length > 0) {
            setLiveMainIngredients(liveMain);
            applyMatchedStarterIngredients(slugs, liveMain, onApplied);
          }
        })
        .catch(() => {
          setCatalogLoadError(true);
        });
    },
    [liveMainIngredients, applyMatchedStarterIngredients]
  );

  const applyScanSession = useCallback(
    (ingredients: Ingredient[], scanId: string) => {
      setSelection({
        selectedIngredients: ingredients,
        mainIngredientIds: ingredients[0] ? [ingredients[0].id] : [],
      });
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
    applyStarterSlugs,
    applyScanSession,
    syncExcludedPantryFromSpices,
  };
}
