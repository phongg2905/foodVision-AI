import { useEffect, useRef, useState } from 'react';
import {
  CuisineCode,
  MaxDurationFilter,
  RecommendationItem,
} from '../api/types';
import { ActiveTab } from '../components/AppLayout';
import { HomeCategoryShortcut } from '../../features/recipes/HomeView';
import {
  buildCatalogUrl,
  buildRecipeDetailUrl,
  buildSpaceUrl,
  CatalogUrlFilters,
  DetailReturnSpace,
  normalizeSpaceTab,
  parseCatalogFiltersFromSearch,
  ParsedCatalogFilters,
  PersonalSpace,
  RoutableSpace,
} from './appRoutes';
import {
  confirmDiscardDialog,
  getUnsavedGuardState,
  runWithUnsavedGuard,
} from './unsavedChangesGuard';

export interface ActiveRecipeDetailState {
  recipeId: string;
  returnTab: DetailReturnSpace;
  recommendationItem?: RecommendationItem;
}

const EMPTY_CATALOG_FILTERS: ParsedCatalogFilters = {
  query: '',
  cuisine: null,
  maxMinutes: null,
  page: 1,
};

const RECOMMENDATION_CTX_STORAGE_KEY = 'foodvision_recipe_ctx_v1';

function readStoredRecommendationItem(
  recipeId: string
): RecommendationItem | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.sessionStorage.getItem(RECOMMENDATION_CTX_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Record<string, RecommendationItem>;
    return parsed?.[recipeId];
  } catch {
    return undefined;
  }
}

function writeStoredRecommendationItem(
  recipeId: string,
  item: RecommendationItem
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(RECOMMENDATION_CTX_STORAGE_KEY);
    const parsed = raw
      ? (JSON.parse(raw) as Record<string, RecommendationItem>)
      : {};
    parsed[recipeId] = item;
    window.sessionStorage.setItem(
      RECOMMENDATION_CTX_STORAGE_KEY,
      JSON.stringify(parsed)
    );
  } catch {
    // Bỏ qua nếu sessionStorage bị hạn chế
  }
}

function isPersonalSpace(space: string): space is PersonalSpace {
  return (
    space === 'favorites' || space === 'history' || space === 'preferences'
  );
}

function parseRouteFromLocation(): {
  tab: RoutableSpace;
  detail: ActiveRecipeDetailState | null;
  catalogFilters: ParsedCatalogFilters;
} {
  if (typeof window === 'undefined') {
    return { tab: 'home', detail: null, catalogFilters: EMPTY_CATALOG_FILTERS };
  }
  try {
    const pathname =
      (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (pathname === '/admin') {
      return {
        tab: 'admin',
        detail: null,
        catalogFilters: EMPTY_CATALOG_FILTERS,
      };
    }

    const params = new URLSearchParams(window.location.search);
    const tab = normalizeSpaceTab(params.get('tab'));
    const recipeId = params.get('recipe');

    if (recipeId && recipeId.trim().length > 0) {
      const returnTab: DetailReturnSpace =
        tab === 'kitchen' ||
        tab === 'recipes' ||
        tab === 'favorites' ||
        tab === 'history' ||
        tab === 'preferences'
          ? tab
          : 'home';
      return {
        tab: returnTab,
        detail: {
          recipeId: recipeId.trim(),
          returnTab,
        },
        catalogFilters: EMPTY_CATALOG_FILTERS,
      };
    }

    const catalogFilters =
      tab === 'recipes'
        ? parseCatalogFiltersFromSearch(window.location.search)
        : EMPTY_CATALOG_FILTERS;

    return { tab, detail: null, catalogFilters };
  } catch {
    return { tab: 'home', detail: null, catalogFilters: EMPTY_CATALOG_FILTERS };
  }
}

function buildRouteUrl(
  tab: RoutableSpace,
  detail: ActiveRecipeDetailState | null,
  catalogFilters?: CatalogUrlFilters
): string {
  if (detail) {
    return buildRecipeDetailUrl(detail.recipeId, detail.returnTab);
  }
  if (tab === 'recipes' && catalogFilters) {
    return buildCatalogUrl(catalogFilters);
  }
  return buildSpaceUrl(tab);
}

function pushRouteHistory(
  tab: RoutableSpace,
  detail: ActiveRecipeDetailState | null,
  catalogFilters?: CatalogUrlFilters
): void {
  if (typeof window === 'undefined' || !window.history?.pushState) return;
  try {
    const targetUrl = buildRouteUrl(tab, detail, catalogFilters);
    const currentUrl = `${window.location.pathname || '/'}${window.location.search || ''}`;
    if (targetUrl !== currentUrl) {
      const currentIndex =
        typeof window.history.state?.foodvisionIndex === 'number'
          ? window.history.state.foodvisionIndex
          : 0;
      if (typeof window.history.state?.foodvisionIndex !== 'number') {
        window.history.replaceState(
          { ...window.history.state, foodvisionIndex: currentIndex },
          '',
          currentUrl
        );
      }
      window.history.pushState(
        {
          tab,
          recipeId: detail?.recipeId ?? null,
          foodvisionIndex: currentIndex + 1,
        },
        '',
        targetUrl
      );
    }
  } catch {
    // Bỏ qua trong môi trường hạn chế History API
  }
}

export function safeScrollToTop(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.scrollTo === 'function' &&
      !window.navigator?.userAgent?.includes('jsdom')
    ) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } catch {
    // Bỏ qua trong môi trường test
  }
}

export function safeScrollElementIntoView(elementId: string): void {
  try {
    if (
      typeof document !== 'undefined' &&
      !window.navigator?.userAgent?.includes('jsdom')
    ) {
      const target = document.getElementById(elementId);
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  } catch {
    // Bỏ qua trong môi trường test
  }
}

export interface UseAppRouteOptions {
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: (
    view?: 'signin' | 'signup' | 'forgot',
    contextMessage?: string
  ) => void;
  closeAuthModal: () => void;
}

export function useAppRoute({
  isAuthenticated,
  isAuthModalOpen,
  openAuthModal,
  closeAuthModal,
}: UseAppRouteOptions) {
  const initialRoute = useRef(parseRouteFromLocation()).current;
  const revertingHistory = useRef(false);
  const lastRoute = useRef({
    url: `${window.location.pathname}${window.location.search}`,
    index: window.history.state?.foodvisionIndex ?? 0,
    state: window.history.state,
  });
  const recommendationCacheRef = useRef<Map<string, RecommendationItem>>(
    new Map()
  );
  const pendingPersonalTabRef = useRef<PersonalSpace | null>(
    isPersonalSpace(initialRoute.tab) && !isAuthenticated
      ? initialRoute.tab
      : null
  );
  const wasAuthenticatedRef = useRef<boolean>(isAuthenticated);

  const [activeTab, setActiveTab] = useState<RoutableSpace>(() =>
    isPersonalSpace(initialRoute.tab) && !isAuthenticated
      ? 'home'
      : initialRoute.tab
  );
  const [activeRecipeDetail, setActiveRecipeDetail] =
    useState<ActiveRecipeDetailState | null>(() => {
      if (!initialRoute.detail) return null;
      const storedItem =
        initialRoute.detail.returnTab === 'kitchen'
          ? readStoredRecommendationItem(initialRoute.detail.recipeId)
          : undefined;
      return storedItem
        ? { ...initialRoute.detail, recommendationItem: storedItem }
        : initialRoute.detail;
    });

  const [catalogSearchQuery, setCatalogSearchQuery] = useState(
    () => initialRoute.catalogFilters.query
  );
  const [catalogPresetCuisine, setCatalogPresetCuisine] =
    useState<CuisineCode | null>(() => initialRoute.catalogFilters.cuisine);
  const [catalogPresetMaxMinutes, setCatalogPresetMaxMinutes] =
    useState<MaxDurationFilter>(() => initialRoute.catalogFilters.maxMinutes);
  const [catalogInitialPage, setCatalogInitialPage] = useState<number>(
    () => initialRoute.catalogFilters.page
  );
  const [catalogPresetRevision, setCatalogPresetRevision] = useState<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastRoute.current = {
      url: `${window.location.pathname}${window.location.search}`,
      index: window.history.state?.foodvisionIndex ?? 0,
      state: window.history.state,
    };
  }, [activeTab, activeRecipeDetail]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyRouteTransition = (
      next: ReturnType<typeof parseRouteFromLocation>
    ) => {
      closeAuthModal();
      if (isPersonalSpace(next.tab) && !isAuthenticated) {
        pendingPersonalTabRef.current = next.tab;
        setActiveTab('home');
        openAuthModal('signin');
        return;
      }
      setActiveTab(next.tab);
      if (next.tab === 'recipes' && !next.detail) {
        setCatalogSearchQuery(next.catalogFilters.query);
        setCatalogPresetCuisine(next.catalogFilters.cuisine);
        setCatalogPresetMaxMinutes(next.catalogFilters.maxMinutes);
        setCatalogInitialPage(next.catalogFilters.page);
        setCatalogPresetRevision((n) => n + 1);
      }
      if (next.detail) {
        const cachedItem =
          next.detail.returnTab === 'kitchen'
            ? (recommendationCacheRef.current.get(next.detail.recipeId) ??
              readStoredRecommendationItem(next.detail.recipeId))
            : undefined;
        setActiveRecipeDetail({
          ...next.detail,
          recommendationItem: cachedItem,
        });
      } else {
        setActiveRecipeDetail(null);
      }
      safeScrollToTop();
    };

    const handlePopState = () => {
      if (revertingHistory.current) {
        revertingHistory.current = false;
        return;
      }
      const targetUrl = `${window.location.pathname}${window.location.search}`;
      const destinationIndex = window.history.state?.foodvisionIndex;
      const targetRoute = parseRouteFromLocation();
      const guard = getUnsavedGuardState();
      if (guard.blockedByBusy || guard.dirty) {
        const previous = lastRoute.current;
        if (
          typeof destinationIndex === 'number' &&
          destinationIndex !== previous.index
        ) {
          revertingHistory.current = true;
          window.history.go(previous.index - destinationIndex);
        } else {
          window.history.pushState(previous.state, '', previous.url);
        }
        if (guard.blockedByBusy) return;
        void confirmDiscardDialog({
          title: guard.title,
          message: guard.message,
        }).then((confirmed) => {
          if (!confirmed) return;
          if (
            targetUrl !== `${window.location.pathname}${window.location.search}`
          ) {
            window.history.pushState(
              {
                tab: targetRoute.tab,
                recipeId: targetRoute.detail?.recipeId ?? null,
              },
              '',
              targetUrl
            );
          }
          applyRouteTransition(targetRoute);
        });
        return;
      }
      applyRouteTransition(targetRoute);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [closeAuthModal, isAuthenticated, openAuthModal]);

  useEffect(() => {
    if (isPersonalSpace(initialRoute.tab) && !wasAuthenticatedRef.current) {
      openAuthModal('signin');
      try {
        window.history?.replaceState?.({ tab: 'home', recipeId: null }, '', '/');
      } catch {
        // Bỏ qua trong môi trường hạn chế History API
      }
    }
    // Chỉ chạy 1 lần lúc khởi tạo khi khách mở thẳng liên kết ?tab=favorites|history|preferences
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isAuthenticated && pendingPersonalTabRef.current) {
      const targetTab = pendingPersonalTabRef.current;
      pendingPersonalTabRef.current = null;
      setActiveRecipeDetail(null);
      setActiveTab(targetTab);
      pushRouteHistory(targetTab, null);
      safeScrollToTop();
    } else if (wasAuthenticatedRef.current && !isAuthenticated) {
      if (isPersonalSpace(activeTab)) {
        setActiveTab('home');
        pushRouteHistory('home', null);
        safeScrollToTop();
      }
    }
    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    if (!isAuthModalOpen && !isAuthenticated) {
      pendingPersonalTabRef.current = null;
    }
  }, [isAuthModalOpen, isAuthenticated]);

  const handleTabChange = (nextRawTab: ActiveTab) => {
    const performTabChange = () => {
      const nextTab = normalizeSpaceTab(
        nextRawTab === 'catalog' ? 'home' : nextRawTab
      );

      if (isPersonalSpace(nextTab) && !isAuthenticated) {
        pendingPersonalTabRef.current = nextTab;
        const contextBySpace: Record<PersonalSpace, string> = {
          favorites: 'Đăng nhập để xem và lưu danh sách món ăn yêu thích.',
          history: 'Đăng nhập để tra cứu và dùng lại lịch sử quét nguyên liệu.',
          preferences:
            'Đăng nhập để thiết lập danh sách dị ứng, gia vị bếp và khẩu vị cá nhân.',
        };
        openAuthModal('signin', contextBySpace[nextTab]);
        return;
      }

      if (nextTab === 'recipes' && activeTab !== 'recipes' && !activeRecipeDetail) {
        setCatalogSearchQuery('');
        setCatalogPresetCuisine(null);
        setCatalogPresetMaxMinutes(null);
        setCatalogInitialPage(1);
        setCatalogPresetRevision((n) => n + 1);
      }
      setActiveRecipeDetail(null);
      setActiveTab(nextTab);
      pushRouteHistory(nextTab, null);
      safeScrollToTop();
    };
    if (nextRawTab !== activeTab || activeRecipeDetail) {
      runWithUnsavedGuard(performTabChange);
    } else {
      performTabChange();
    }
  };

  const handleOpenRecipesWithPreset = (preset?: HomeCategoryShortcut) => {
    runWithUnsavedGuard(() => {
      const nextFilters: CatalogUrlFilters = {
        query: preset?.query ?? '',
        cuisine: preset?.cuisine ?? null,
        maxMinutes: preset?.maxMinutes ?? null,
        page: 1,
      };
      setCatalogSearchQuery(nextFilters.query ?? '');
      setCatalogPresetCuisine(nextFilters.cuisine ?? null);
      setCatalogPresetMaxMinutes(nextFilters.maxMinutes ?? null);
      setCatalogInitialPage(1);
      setCatalogPresetRevision((n) => n + 1);
      setActiveRecipeDetail(null);
      setActiveTab('recipes');
      pushRouteHistory('recipes', null, nextFilters);
      safeScrollToTop();
    });
  };

  const handleQuickSearchSubmit = (query: string) => {
    runWithUnsavedGuard(() => {
      const nextFilters: CatalogUrlFilters = {
        query,
        cuisine: null,
        maxMinutes: null,
        page: 1,
      };
      setCatalogSearchQuery(query);
      setCatalogPresetCuisine(null);
      setCatalogPresetMaxMinutes(null);
      setCatalogInitialPage(1);
      setCatalogPresetRevision((n) => n + 1);
      setActiveRecipeDetail(null);
      setActiveTab('recipes');
      pushRouteHistory('recipes', null, nextFilters);
      safeScrollToTop();
    });
  };

  const navigateToKitchen = (scrollTargetId?: string) => {
    setActiveRecipeDetail(null);
    setActiveTab('kitchen');
    pushRouteHistory('kitchen', null);
    if (scrollTargetId) {
      safeScrollElementIntoView(scrollTargetId);
    } else {
      safeScrollToTop();
    }
  };

  const handleOpenRecipeDetail = (
    recipeId: string,
    returnTab: DetailReturnSpace,
    recommendationItem?: RecommendationItem
  ) => {
    runWithUnsavedGuard(() => {
      if (recommendationItem) {
        recommendationCacheRef.current.set(recipeId, recommendationItem);
        writeStoredRecommendationItem(recipeId, recommendationItem);
      }
      const nextDetail: ActiveRecipeDetailState = {
        recipeId,
        returnTab,
        recommendationItem,
      };
      setActiveRecipeDetail(nextDetail);
      pushRouteHistory(returnTab, nextDetail);
      safeScrollToTop();
    });
  };

  const handleBackFromDetail = () => {
    runWithUnsavedGuard(() => {
      const returnTab = activeRecipeDetail?.returnTab ?? 'home';
      setActiveRecipeDetail(null);
      setActiveTab(returnTab);
      pushRouteHistory(
        returnTab,
        null,
        returnTab === 'recipes'
          ? {
              query: catalogSearchQuery,
              cuisine: catalogPresetCuisine,
              maxMinutes: catalogPresetMaxMinutes,
              page: catalogInitialPage,
            }
          : undefined
      );
      safeScrollToTop();
    });
  };

  const syncCatalogFilters = (filters: {
    cuisine: CuisineCode | null;
    maxMinutes: MaxDurationFilter;
    page: number;
  }) => {
    setCatalogPresetCuisine(filters.cuisine);
    setCatalogPresetMaxMinutes(filters.maxMinutes);
    setCatalogInitialPage(filters.page);
  };

  const detailBackLabel =
    activeRecipeDetail?.returnTab === 'kitchen'
      ? 'Quay lại Hôm nay nấu gì?'
      : activeRecipeDetail?.returnTab === 'favorites'
        ? 'Quay lại Món ăn yêu thích'
        : activeRecipeDetail?.returnTab === 'recipes'
          ? 'Quay lại Kho công thức'
          : 'Quay lại Trang chủ';

  return {
    activeTab,
    activeRecipeDetail,
    detailBackLabel,
    catalogSearchQuery,
    setCatalogSearchQuery,
    catalogPresetCuisine,
    catalogPresetMaxMinutes,
    catalogInitialPage,
    catalogPresetRevision,
    handleTabChange,
    handleOpenRecipesWithPreset,
    handleQuickSearchSubmit,
    navigateToKitchen,
    handleOpenRecipeDetail,
    handleBackFromDetail,
    syncCatalogFilters,
  };
}
