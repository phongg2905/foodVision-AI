import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, SearchX } from 'lucide-react';
import {
  CuisineCode,
  MaxDurationFilter,
  RecipeSummary,
} from '../../shared/api/types';
import {
  buildCatalogUrl,
  parseCatalogFiltersFromSearch,
} from '../../shared/utils/appRoutes';
import { CUISINE_LABELS } from '../../shared/utils/cuisineLabels';
import { safeScrollToTop } from '../../shared/utils/useAppRoute';
import { listRecipes } from '../../shared/api/recipesApi';
import {
  Button,
  EmptyState,
  InlineAlert,
  RecipeCardSkeleton,
} from '../../shared/ui';
import { RecipeFilterBar } from './components/RecipeFilterBar';
import { RecipeCard } from './components/RecipeCard';
import { RecipePagination } from './components/RecipePagination';

export interface RecipeCatalogViewProps {
  pageSize?: number;
  externalSearchQuery?: string;
  onExternalSearchQueryChange?: (query: string) => void;
  initialCuisine?: CuisineCode | null;
  initialMaxMinutes?: MaxDurationFilter;
  initialPage?: number;
  presetRevision?: number;
  syncUrl?: boolean;
  onFiltersSync?: (filters: {
    query: string;
    cuisine: CuisineCode | null;
    maxMinutes: MaxDurationFilter;
    page: number;
  }) => void;
  onSelectRecipe?: (recipeId: string) => void;
  favoriteRecipeIds?: Set<string>;
  pendingFavoriteIds?: Set<string>;
  isFavoriteStateLoading?: boolean;
  onToggleFavorite?: (recipeId: string) => void;
  isGuest?: boolean;
}

export const RecipeCatalogView: React.FC<RecipeCatalogViewProps> = ({
  pageSize = 12,
  externalSearchQuery,
  onExternalSearchQueryChange,
  initialCuisine = null,
  initialMaxMinutes = null,
  initialPage = 1,
  presetRevision = 0,
  syncUrl = false,
  onFiltersSync,
  onSelectRecipe,
  favoriteRecipeIds,
  pendingFavoriteIds,
  isFavoriteStateLoading = false,
  onToggleFavorite,
  isGuest = false,
}) => {
  const initialFromUrl = useRef(
    syncUrl && typeof window !== 'undefined'
      ? parseCatalogFiltersFromSearch(window.location.search)
      : null
  ).current;

  const [internalQuery, setInternalQuery] = useState(
    () => initialFromUrl?.query ?? ''
  );
  const searchQuery =
    externalSearchQuery !== undefined ? externalSearchQuery : internalQuery;

  const setSearchQuery = (next: string) => {
    if (onExternalSearchQueryChange) {
      onExternalSearchQueryChange(next);
    } else {
      setInternalQuery(next);
    }
  };

  const [appliedQuery, setAppliedQuery] = useState(searchQuery);
  const [selectedCuisine, setSelectedCuisine] = useState<CuisineCode | null>(
    () => initialCuisine ?? initialFromUrl?.cuisine ?? null
  );
  const [selectedMaxMinutes, setSelectedMaxMinutes] =
    useState<MaxDurationFilter>(
      () => initialMaxMinutes ?? initialFromUrl?.maxMinutes ?? null
    );
  const [offset, setOffset] = useState(() => {
    const startPage =
      initialPage > 1 ? initialPage : (initialFromUrl?.page ?? 1);
    return Math.max(0, (startPage - 1) * pageSize);
  });

  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [retryTick, setRetryTick] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'editorial' | 'compact'>('editorial');
  const prevSearchQueryRef = useRef(searchQuery);
  const lastPresetRevisionRef = useRef(presetRevision);
  const onFiltersSyncRef = useRef(onFiltersSync);
  onFiltersSyncRef.current = onFiltersSync;

  const currentPage = Math.floor(offset / pageSize) + 1;

  useEffect(() => {
    if (presetRevision !== lastPresetRevisionRef.current) {
      lastPresetRevisionRef.current = presetRevision;
      prevSearchQueryRef.current = searchQuery;
      setAppliedQuery(searchQuery);
      setSelectedCuisine(initialCuisine);
      setSelectedMaxMinutes(initialMaxMinutes);
      setOffset(Math.max(0, (initialPage - 1) * pageSize));
      return;
    }
    if (searchQuery !== prevSearchQueryRef.current) {
      prevSearchQueryRef.current = searchQuery;
      setAppliedQuery(searchQuery);
      setOffset(0);
    }
  }, [
    presetRevision,
    searchQuery,
    initialCuisine,
    initialMaxMinutes,
    initialPage,
    pageSize,
  ]);

  useEffect(() => {
    onFiltersSyncRef.current?.({
      query: appliedQuery,
      cuisine: selectedCuisine,
      maxMinutes: selectedMaxMinutes,
      page: currentPage,
    });
    if (
      !syncUrl ||
      typeof window === 'undefined' ||
      !window.history?.replaceState
    ) {
      return;
    }
    try {
      const targetUrl = buildCatalogUrl({
        query: appliedQuery,
        cuisine: selectedCuisine,
        maxMinutes: selectedMaxMinutes,
        page: currentPage,
      });
      const currentUrl = `${window.location.pathname || '/'}${window.location.search || ''}`;
      if (targetUrl !== currentUrl) {
        window.history.replaceState(window.history.state, '', targetUrl);
      }
    } catch {
      // Bỏ qua trong môi trường hạn chế History API
    }
  }, [
    syncUrl,
    appliedQuery,
    selectedCuisine,
    selectedMaxMinutes,
    currentPage,
  ]);

  const handleSearchSubmit = (query: string) => {
    setSearchQuery(query);
    setAppliedQuery(query);
    setOffset(0);
  };

  useEffect(() => {
    let isCancelled = false;
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    listRecipes(
      {
        q: appliedQuery,
        cuisine_code: selectedCuisine,
        max_total_minutes: selectedMaxMinutes,
        limit: pageSize,
        offset,
      },
      controller.signal
    )
      .then((response) => {
        if (isCancelled) return;
        setRecipes(response.items);
        setTotal(response.total);
      })
      .catch((err: unknown) => {
        if (isCancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách công thức món ăn.'
        );
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [
    appliedQuery,
    selectedCuisine,
    selectedMaxMinutes,
    pageSize,
    offset,
    retryTick,
  ]);

  const handleCuisineChange = (cuisine: CuisineCode | null) => {
    setSelectedCuisine(cuisine);
    setOffset(0);
  };

  const handleMaxMinutesChange = (minutes: MaxDurationFilter) => {
    setSelectedMaxMinutes(minutes);
    setOffset(0);
  };

  const handlePageOffsetChange = (nextOffset: number) => {
    setOffset(nextOffset);
    safeScrollToTop();
  };

  const handleResetFilters = () => {
    setSearchResetKey((n) => n + 1);
    setSearchQuery('');
    setAppliedQuery('');
    setSelectedCuisine(null);
    setSelectedMaxMinutes(null);
    setOffset(0);
  };

  const activeFilterParts: string[] = [];
  if (appliedQuery.trim()) activeFilterParts.push(`“${appliedQuery.trim()}”`);
  if (selectedCuisine) activeFilterParts.push(CUISINE_LABELS[selectedCuisine]);
  if (selectedMaxMinutes) activeFilterParts.push(`≤ ${selectedMaxMinutes} phút`);

  const emptyDescription =
    activeFilterParts.length > 0
      ? `Chưa có công thức khớp ${activeFilterParts.join(' · ')}. Hãy thử bỏ bớt điều kiện lọc hoặc đổi từ khóa.`
      : 'Thử tìm kiếm với từ khóa khác hoặc mở rộng bộ lọc nền ẩm thực và thời gian chế biến.';

  return (
    <div data-testid="recipes-page-view" className="space-y-4">
      <RecipeFilterBar
        standalonePage
        isLoading={isLoading}
        searchQuery={searchQuery}
        appliedQuery={appliedQuery}
        onSearchQueryChange={handleSearchSubmit}
        searchResetKey={searchResetKey}
        selectedCuisine={selectedCuisine}
        onCuisineChange={handleCuisineChange}
        selectedMaxMinutes={selectedMaxMinutes}
        onMaxMinutesChange={handleMaxMinutesChange}
        onResetFilters={handleResetFilters}
        totalCount={total}
        pageSize={pageSize}
        currentPage={currentPage}
        visibleCount={recipes.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {errorMessage && (
        <InlineAlert
          tone="danger"
          action={
            <Button
              size="sm"
              variant="danger"
              onClick={() => setRetryTick((n) => n + 1)}
            >
              Thử tải lại công thức
            </Button>
          }
        >
          {errorMessage}
        </InlineAlert>
      )}

      {isLoading && recipes.length > 0 && (
        <p role="status" className="text-sm text-muted">
          Đang cập nhật công thức… Danh sách trước vẫn hiển thị cho đến khi tải
          xong.
        </p>
      )}
      {errorMessage && recipes.length > 0 && (
        <p className="text-sm text-muted">
          Đang hiển thị danh sách tải thành công trước đó; kết quả chưa cập nhật
          theo bộ lọc mới.
        </p>
      )}
      {isLoading && recipes.length === 0 ? (
        <div
          aria-label="Đang tải danh sách công thức"
          className={
            viewMode === 'editorial'
              ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          {Array.from({ length: viewMode === 'editorial' ? 8 : 9 }).map((_, index) => (
            <RecipeCardSkeleton key={index} compact={viewMode === 'compact'} />
          ))}
        </div>
      ) : errorMessage && recipes.length === 0 ? null : recipes.length === 0 ? (
        <EmptyState
          data-testid="recipes-empty-state"
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="Không tìm thấy công thức phù hợp"
          description={emptyDescription}
          action={
            <Button
              variant="primary"
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              onClick={handleResetFilters}
            >
              Xóa bộ lọc
            </Button>
          }
        />
      ) : (
        <>
          <div
            aria-busy={isLoading}
            data-testid="recipe-catalog-grid"
            data-view-mode={viewMode}
            className={
              viewMode === 'editorial'
                ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
            }
          >
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                variant={viewMode}
                headingLevel="h2"
                onSelectRecipe={onSelectRecipe}
                isFavorited={favoriteRecipeIds?.has(recipe.id)}
                isFavoritePending={isFavoriteStateLoading || pendingFavoriteIds?.has(recipe.id)}
                onToggleFavorite={onToggleFavorite}
                isGuest={isGuest}
              />
            ))}
          </div>

          {!errorMessage && (
            <RecipePagination
              total={total}
              limit={pageSize}
              offset={offset}
              isLoading={isLoading}
              onOffsetChange={handlePageOffsetChange}
            />
          )}
        </>
      )}
    </div>
  );
};
