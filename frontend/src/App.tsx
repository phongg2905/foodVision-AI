import React, { lazy, useEffect, useRef, useState } from 'react';
import { getMyPreferences } from './shared/api/preferencesApi';
import { Ingredient, UserPreferencesView } from './shared/api/types';
import { listFavorites } from './shared/api/userFeaturesApi';
import { AppLayout } from './shared/components/AppLayout';
import { Button, ConfirmDialogHost, InlineAlert } from './shared/ui';
import { ActionToast, ToastViewport } from './shared/ui/ActionToast';
import { FeatureBoundary } from './shared/ui/FeatureBoundary';
import { safeScrollElementIntoView, safeScrollToTop, useAppRoute } from './shared/utils/useAppRoute';
import { useFavoriteMutation } from './shared/utils/useFavoriteMutation';
import { useKitchenDraft } from './shared/utils/useKitchenDraft';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { AuthModal } from './features/auth/AuthModal';
import { HomeView } from './features/recipes/HomeView';

const RecipeCatalogView = lazy(() =>
  import('./features/recipes/RecipeCatalogView').then((module) => ({
    default: module.RecipeCatalogView,
  }))
);
const RecipeDetailView = lazy(() =>
  import('./features/recipes/RecipeDetailView').then((module) => ({
    default: module.RecipeDetailView,
  }))
);
const IngredientKitchenView = lazy(() =>
  import('./features/search/IngredientKitchenView').then((module) => ({
    default: module.IngredientKitchenView,
  }))
);
const RecommendationResultsView = lazy(() =>
  import('./features/recommend/RecommendationResultsView').then((module) => ({
    default: module.RecommendationResultsView,
  }))
);
const FavoritesView = lazy(() =>
  import('./features/user/FavoritesView').then((module) => ({
    default: module.FavoritesView,
  }))
);
const ScanHistoryView = lazy(() =>
  import('./features/user/ScanHistoryView').then((module) => ({
    default: module.ScanHistoryView,
  }))
);
const PreferencesView = lazy(() =>
  import('./features/user/PreferencesView').then((module) => ({
    default: module.PreferencesView,
  }))
);
const AdminCmsView = lazy(() =>
  import('./features/admin/AdminCmsView').then((module) => ({
    default: module.AdminCmsView,
  }))
);

const EMPTY_FAVORITE_IDS = new Set<string>();

const AppContent: React.FC = () => {
  const {
    user,
    accessToken,
    authNotice,
    isAuthenticated,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
  } = useAuth();

  const route = useAppRoute({
    isAuthenticated,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
  });
  const needsIngredientCatalog =
    isAuthenticated ||
    (!route.activeRecipeDetail &&
      (route.activeTab === 'kitchen' ||
        route.activeTab === 'preferences' ||
        route.activeTab === 'history'));
  const kitchen = useKitchenDraft({ enabled: needsIngredientCatalog });

  const ownerId = isAuthenticated ? user?.id ?? null : null;
  const pantryOverrideOwner = useRef<string | null>(null);
  const favoriteReadRevision = useRef(0);
  const [favorites, setFavorites] = useState<{ owner: string; ids: Set<string> } | null>(null);
  const [favoritesFailedOwner, setFavoritesFailedOwner] = useState<string | null>(null);
  const [favoritesRetry, setFavoritesRetry] = useState(0);
  const loadedFavoritesOwner = favorites?.owner;
  const favoritesReady = ownerId !== null && loadedFavoritesOwner === ownerId;
  const favoriteRecipeIds = (favoritesReady ? favorites?.ids : undefined) ?? EMPTY_FAVORITE_IDS;
  const favoritesCount = favoriteRecipeIds.size;
  const favoritesFailed = ownerId !== null && favoritesFailedOwner === ownerId;
  const favoritesLoading = ownerId !== null && !favoritesReady && !favoritesFailed;
  const [userPreferences, setUserPreferences] =
    useState<UserPreferencesView | null>(null);
  const [preferencesOwner, setPreferencesOwner] = useState<string | null>(null);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState<boolean>(false);
  const [submittedKitchenKey, setSubmittedKitchenKey] = useState<string | null>(null);
  const kitchenPreferences = preferencesOwner === user?.id ? userPreferences : null;
  const maxKitchenMinutes = kitchen.timeLimitMode === 'limit' ? kitchen.desiredMinutes : null;
  const kitchenDraftKey = JSON.stringify([
    kitchen.selectedIngredients.map((item) => item.id),
    kitchen.mainIngredientIds,
    kitchen.excludedPantryIds,
    kitchen.desiredMinutes,
    maxKitchenMinutes,
    kitchen.activeScanId,
    isAuthenticated ? user?.id : null,
    Boolean(authNotice),
    kitchenPreferences?.allergic_ingredient_ids,
    kitchenPreferences?.excluded_allergen_ids,
    kitchenPreferences?.available_equipment,
    kitchenPreferences?.favorite_ingredient_ids,
  ]);
  const kitchenSearchEnabled = submittedKitchenKey === kitchenDraftKey;

  useEffect(() => {
    setSubmittedKitchenKey((submitted) => submitted === kitchenDraftKey ? submitted : null);
  }, [kitchenDraftKey]);

  useEffect(() => {
    pantryOverrideOwner.current = null;
    setFavorites(null);
    setFavoritesFailedOwner(null);
  }, [ownerId]);

  useEffect(() => {
    if (!ownerId || !accessToken || loadedFavoritesOwner === ownerId) return;
    const controller = new AbortController();
    const { signal } = controller;
    const revision = favoriteReadRevision.current;
    const isCurrent = () => !signal.aborted && revision === favoriteReadRevision.current;
    setFavoritesFailedOwner(null);

    const loadFavorites = async () => {
      const ids = new Set<string>();
      const firstPage = await listFavorites(50, 0, signal);
      let page = firstPage;
      for (let offset = 0; isCurrent();) {
        page.items.forEach((item) => ids.add(item.recipe_id));
        offset += page.items.length;
        if (offset >= firstPage.total || page.items.length === 0) break;
        page = await listFavorites(50, offset, signal);
      }
      if (!isCurrent()) return;
      setFavorites({ owner: ownerId, ids });
    };

    void loadFavorites().catch(() => {
      if (isCurrent()) setFavoritesFailedOwner(ownerId);
    });
    return () => controller.abort();
  }, [ownerId, accessToken, loadedFavoritesOwner, favoritesRetry]);

  useEffect(() => {
    if (!ownerId || !accessToken) {
      setUserPreferences(null);
      setIsVerifiedAdmin(false);
      kitchen.setActiveScanId(null);
      return;
    }

    let isCancelled = false;
    const controller = new AbortController();

    Promise.all([
      getMyPreferences(controller.signal).catch(() => null),
      import('./shared/api/adminApi')
        .then(({ listAdminRecipes }) =>
          listAdminRecipes(null, 1, 0, controller.signal)
        )
        .then(() => true)
        .catch(() => false),
    ]).then(([prefRes, adminOk]) => {
      if (isCancelled || controller.signal.aborted) return;

      setIsVerifiedAdmin(Boolean(adminOk));

      if (prefRes) {
        setPreferencesOwner(ownerId);
        setUserPreferences(prefRes);
        if (prefRes.updated_at && pantryOverrideOwner.current !== ownerId) {
          kitchen.syncExcludedPantryFromSpices(prefRes.kitchen_spice_ids);
        }
      } else {
        setUserPreferences(null);
      }
    });

    return () => {
      isCancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    ownerId,
    accessToken,
    kitchen.livePantryIngredients,
    kitchen.syncExcludedPantryFromSpices,
  ]);

  const handleFavoriteChange = (recipeId: string, nextSaved: boolean) => {
    if (!ownerId) return;
    if (!favoritesReady) {
      // A mutation can shift rows between pages. Restart any incomplete read.
      favoriteReadRevision.current += 1;
      setFavoritesRetry((n) => n + 1);
    }
    setFavorites((current) => {
      if (current?.owner !== ownerId) return current;
      const ids = new Set(current.ids);
      if (nextSaved) ids.add(recipeId);
      else ids.delete(recipeId);
      return { owner: ownerId, ids };
    });
  };

  const handleExcludedPantryIdsChange = (ids: string[]) => {
    pantryOverrideOwner.current = ownerId;
    kitchen.setExcludedPantryIds(ids);
  };

  const handleReuseScanSession = (
    ingredients: Ingredient[],
    scanId: string
  ) => {
    kitchen.applyScanSession(ingredients, scanId);
    route.navigateToKitchen();
  };

  const handlePreferencesSaved = (saved: UserPreferencesView) => {
    pantryOverrideOwner.current = ownerId;
    setPreferencesOwner(ownerId);
    setUserPreferences(saved);
    kitchen.syncExcludedPantryFromSpices(saved.kitchen_spice_ids);
  };

  const favoriteMutation = useFavoriteMutation(
    isAuthenticated && user?.id && accessToken
      ? `${user.id}:${accessToken}`
      : '',
    handleFavoriteChange
  );

  const handleQuickToggleFavorite = (recipeId: string) => {
    if (!isAuthenticated) {
      openAuthModal(
        'signin',
        'Đăng nhập để lưu món ăn vào sổ tay yêu thích của bạn.'
      );
      return Promise.resolve(false);
    }
    if (!favoritesReady) {
      if (favoritesFailed) setFavoritesRetry((n) => n + 1);
      return Promise.resolve(false);
    }
    return favoriteMutation.mutate(recipeId, !favoriteRecipeIds.has(recipeId));
  };

  if (!route.activeRecipeDetail && route.activeTab === 'admin') {
    return (
      <>
        {authNotice && (
          <InlineAlert
            tone="warning"
            action={
              <Button size="sm" onClick={() => openAuthModal('signin')}>
                Đăng nhập lại
              </Button>
            }
          >
            {authNotice}
          </InlineAlert>
        )}
        <FeatureBoundary
          resetKey={`admin:${user?.id ?? 'guest'}`}
          onBack={() => route.handleTabChange('home')}
        >
          <AdminCmsView
            key={user?.id ?? 'guest'}
            onBackHome={() => route.handleTabChange('home')}
          />
        </FeatureBoundary>
        <AuthModal />
      </>
    );
  }

  return (
    <>
      <AppLayout
        activeTab={
          route.activeRecipeDetail
            ? route.activeRecipeDetail.returnTab
            : route.activeTab
        }
        onTabChange={route.handleTabChange}
        selectedMainCount={kitchen.selectedIngredients.length}
        favoritesCount={favoritesCount}
        isVerifiedAdmin={isVerifiedAdmin}
        isDetailView={Boolean(route.activeRecipeDetail)}
        quickSearchQuery={route.catalogSearchQuery}
        onQuickSearchChange={route.setCatalogSearchQuery}
        onQuickSearchSubmit={route.handleQuickSearchSubmit}
        onQuickSearchSelectRecipe={(recipeId) =>
          route.handleOpenRecipeDetail(
            recipeId,
            route.activeTab === 'kitchen' ||
              route.activeTab === 'recipes' ||
              route.activeTab === 'favorites' ||
              route.activeTab === 'history' ||
              route.activeTab === 'preferences'
              ? route.activeTab
              : 'home'
          )
        }
      >
        {authNotice && (
          <InlineAlert
            tone="warning"
            className="mb-4"
            action={
              <Button size="sm" onClick={() => openAuthModal('signin')}>
                Đăng nhập lại
              </Button>
            }
          >
            {authNotice}
          </InlineAlert>
        )}
        {favoritesFailed && (route.activeRecipeDetail || route.activeTab === 'home' || route.activeTab === 'recipes') && (
          <InlineAlert
            tone="danger"
            className="mb-4"
            action={<Button size="sm" variant="outline" onClick={() => setFavoritesRetry((n) => n + 1)}>Thử lại</Button>}
          >
            Chưa thể tải trạng thái món yêu thích.
          </InlineAlert>
        )}
        {favoriteMutation.failure && (
          <InlineAlert
            tone="danger"
            className="mb-4"
            action={
              <Button
                size="sm"
                variant="outline"
                isLoading={favoriteMutation.pendingIds.has(
                  favoriteMutation.failure.recipeId
                )}
                onClick={favoriteMutation.retry}
              >
                Thử lại lưu yêu thích
              </Button>
            }
          >
            {favoriteMutation.failure.message}
          </InlineAlert>
        )}

        <FeatureBoundary
          resetKey={route.activeRecipeDetail?.recipeId ?? route.activeTab}
          onBack={() => route.handleTabChange('home')}
        >
          {route.activeRecipeDetail ? (
            <RecipeDetailView
              recipeId={route.activeRecipeDetail.recipeId}
              backLabel={route.detailBackLabel}
              recommendationContext={
                route.activeRecipeDetail.recommendationItem
              }
              activeScanId={kitchen.activeScanId}
              isFavorited={favoriteRecipeIds.has(
                route.activeRecipeDetail.recipeId
              )}
              onFavoriteChange={handleFavoriteChange}
              onToggleFavorite={handleQuickToggleFavorite}
              isFavoritePending={favoritesLoading || favoriteMutation.pendingIds.has(
                route.activeRecipeDetail.recipeId
              )}
              onBack={route.handleBackFromDetail}
            />
          ) : route.activeTab === 'home' ? (
            <HomeView
              onOpenRecipesPage={route.handleOpenRecipesWithPreset}
              onOpenKitchen={() => route.handleTabChange('kitchen')}
              onOpenCamera={() => {
                kitchen.setOpenCameraRequest(true);
                route.handleTabChange('kitchen');
              }}
              onOpenPreferences={() => route.handleTabChange('preferences')}
              onApplyStarterSlugs={(slugs) =>
                kitchen.applyStarterSlugs(slugs, () => route.navigateToKitchen())
              }
              favoriteRecipeIds={favoriteRecipeIds}
              pendingFavoriteIds={favoriteMutation.pendingIds}
              isFavoriteStateLoading={favoritesLoading}
              onToggleFavorite={handleQuickToggleFavorite}
              onSelectRecipe={(recipeId) =>
                route.handleOpenRecipeDetail(recipeId, 'home')
              }
            />
          ) : route.activeTab === 'recipes' ? (
            <RecipeCatalogView
              syncUrl
              externalSearchQuery={route.catalogSearchQuery}
              onExternalSearchQueryChange={route.setCatalogSearchQuery}
              initialCuisine={route.catalogPresetCuisine}
              initialMaxMinutes={route.catalogPresetMaxMinutes}
              initialPage={route.catalogInitialPage}
              presetRevision={route.catalogPresetRevision}
              onFiltersSync={route.syncCatalogFilters}
              favoriteRecipeIds={favoriteRecipeIds}
              pendingFavoriteIds={favoriteMutation.pendingIds}
              isFavoriteStateLoading={favoritesLoading}
              onToggleFavorite={handleQuickToggleFavorite}
              isGuest={!isAuthenticated}
              onSelectRecipe={(recipeId) =>
                route.handleOpenRecipeDetail(recipeId, 'recipes')
              }
            />
          ) : route.activeTab === 'favorites' ? (
            <FavoritesView
              key={user?.id ?? 'guest'}
              refreshKey={favoriteMutation.successVersion}
              onRemoveFavorite={(recipeId) =>
                favoriteMutation.mutate(recipeId, false)
              }
              onRestoreFavorite={(recipeId) =>
                favoriteMutation.mutate(recipeId, true)
              }
              onBackHome={() => route.handleTabChange('home')}
              onNavigateSpace={(space) => route.handleTabChange(space)}
              onSelectRecipe={(recipeId) =>
                route.handleOpenRecipeDetail(recipeId, 'favorites')
              }
              onExploreCatalog={() => route.handleTabChange('recipes')}
            />
          ) : route.activeTab === 'history' ? (
            <ScanHistoryView
              key={user?.id ?? 'guest'}
              knownIngredients={kitchen.knownCatalogIngredients}
              favoritesCount={favoritesCount}
              onBackHome={() => route.handleTabChange('home')}
              onNavigateSpace={(space) => route.handleTabChange(space)}
              onReuseScanSession={handleReuseScanSession}
              onOpenKitchen={() => route.handleTabChange('kitchen')}
              onOpenCamera={() => {
                kitchen.setOpenCameraRequest(true);
                route.handleTabChange('kitchen');
              }}
            />
          ) : route.activeTab === 'preferences' ? (
            <PreferencesView
              key={user?.id ?? 'guest'}
              catalogMainIngredients={kitchen.liveMainIngredients}
              pantryIngredients={kitchen.livePantryIngredients}
              initialPreferences={
                preferencesOwner === user?.id ? userPreferences : null
              }
              favoritesCount={favoritesCount}
              isVerifiedAdmin={isVerifiedAdmin}
              onBackHome={() => route.handleTabChange('home')}
              onNavigateSpace={(space) => route.handleTabChange(space)}
              onOpenAdmin={() => route.handleTabChange('admin')}
              onPreferencesSaved={handlePreferencesSaved}
            />
          ) : (
            <div
              data-testid="kitchen-studio-workspace"
              data-layout-stage={
                kitchen.selectedIngredients.length > 0
                  ? 'studio-split'
                  : 'studio-empty'
              }
              className="space-y-4"
            >
              <div className="pt-0.5">
                <h1 className="font-serif text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[30px]">
                  Hôm nay nấu gì?
                </h1>
              </div>

              {kitchen.catalogLoadError && (
                <InlineAlert
                  tone="warning"
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={kitchen.retryCatalog}
                    >
                      Thử tải lại danh mục
                    </Button>
                  }
                >
                  Chưa tải đủ danh mục nguyên liệu từ máy chủ. Bạn vẫn có thể gõ
                  tên nguyên liệu hoặc thử tải lại.
                </InlineAlert>
              )}

              {/* Cột trái Giỏ bếp cố định vị trí; cột phải chuyển mượt từ Quét ảnh & Giỏ mẫu sang Món gợi ý */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                <div
                  className="lg:sticky lg:col-span-4"
                  style={{ top: 'calc(var(--fv-header-height, 70px) + 16px)' }}
                >
                  <IngredientKitchenView
                    studioMode
                    studioSearchEnabled={kitchenSearchEnabled}
                    selectedIngredients={kitchen.selectedIngredients}
                    onSelectedIngredientsChange={kitchen.setSelectedIngredients}
                    excludedPantryIds={kitchen.excludedPantryIds}
                    onExcludedPantryIdsChange={handleExcludedPantryIdsChange}
                    mainIngredientIds={kitchen.mainIngredientIds}
                    onMainIngredientIdsChange={kitchen.setMainIngredientIds}
                    desiredMinutes={kitchen.desiredMinutes}
                    onDesiredMinutesChange={kitchen.setDesiredMinutes}
                    timeLimitMode={kitchen.timeLimitMode}
                    onTimeLimitModeChange={kitchen.setTimeLimitMode}
                    allergicCount={
                      preferencesOwner === user?.id
                        ? (userPreferences?.allergic_ingredient_ids.length ?? 0)
                        : 0
                    }
                    onOpenPreferences={() => route.handleTabChange('preferences')}
                    openCameraRequest={kitchen.openCameraRequest}
                    onCameraRequestHandled={() =>
                      kitchen.setOpenCameraRequest(false)
                    }
                    scanId={kitchen.activeScanId}
                    onScanIdChange={kitchen.setActiveScanId}
                    onTriggerRecommend={() => {
                      setSubmittedKitchenKey(kitchenDraftKey);
                      document.getElementById('live-recommendations-panel')?.focus({ preventScroll: true });
                      safeScrollElementIntoView('live-recommendations-panel');
                    }}
                    sharedMainIngredients={kitchen.liveMainIngredients}
                    sharedPantryIngredients={kitchen.livePantryIngredients}
                    sharedPantryStatus={kitchen.pantryLoadStatus}
                    sharedCatalogError={kitchen.catalogLoadError}
                    onRetrySharedCatalog={kitchen.retryCatalog}
                  />
                </div>

                <div
                  id="live-recommendations-panel"
                  role="region"
                  aria-label="Kết quả tìm món"
                  tabIndex={-1}
                  className="min-w-0 scroll-mt-[calc(var(--fv-header-height,70px)+16px)] lg:col-span-8"
                >
                  <RecommendationResultsView
                    embeddedInStudio
                    searchEnabled={kitchenSearchEnabled}
                    maxCookMinutes={maxKitchenMinutes}
                    selectedIngredients={kitchen.selectedIngredients}
                    knownCatalogIngredients={kitchen.knownCatalogIngredients}
                    excludedPantryIds={kitchen.excludedPantryIds}
                    allergicIngredientIds={kitchenPreferences?.allergic_ingredient_ids}
                    excludedAllergenIds={kitchenPreferences?.excluded_allergen_ids}
                    availableEquipment={kitchenPreferences?.available_equipment}
                    favoriteIngredientIds={kitchenPreferences?.favorite_ingredient_ids}
                    authSyncKey={user?.id ?? 'guest'}
                    mainIngredientIds={kitchen.mainIngredientIds}
                    onMainIngredientIdsChange={kitchen.setMainIngredientIds}
                    desiredMinutes={kitchen.desiredMinutes}
                    onDesiredMinutesChange={kitchen.setDesiredMinutes}
                    scanId={kitchen.activeScanId}
                    onBackToKitchen={() => safeScrollToTop()}
                    onApplyStarterSlugs={(slugs) =>
                      kitchen.applyStarterSlugs(slugs, () =>
                        route.navigateToKitchen()
                      )
                    }
                    onOpenCamera={() => kitchen.setOpenCameraRequest(true)}
                    onOpenPreferences={() => route.handleTabChange('preferences')}
                    onSelectRecipe={(recipeId, item) =>
                      route.handleOpenRecipeDetail(recipeId, 'kitchen', item)
                    }
                  />
                </div>
              </div>
            </div>
          )}
        </FeatureBoundary>
      </AppLayout>

      <AuthModal />
      <ActionToast
        key={favoriteMutation.successVersion}
        message={favoriteMutation.success}
      />
    </>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <ToastViewport />
    <ConfirmDialogHost />
    <AppContent />
  </AuthProvider>
);

export default App;
