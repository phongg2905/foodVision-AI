import React, { useEffect, useState } from 'react';
import { Clock, Heart, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  addFavorite,
  listFavorites,
  removeFavorite,
} from '../../shared/api/userFeaturesApi';
import { ActionToast } from '../../shared/ui/ActionToast';
import { FavoriteView } from '../../shared/api/types';
import { CUISINE_LABELS } from '../../shared/utils/cuisineLabels';
import { normalizeVietnamese } from '../../shared/utils/vietnamese';
import { RecipeImage } from '../../shared/components/RecipeImage';
import {
  PersonalSpaceLayout,
  PersonalTabKey,
} from '../../shared/components/PersonalSpaceLayout';
import {
  AppLink,
  Button,
  EmptyState,
  InlineAlert,
  RecipeCardSkeleton,
} from '../../shared/ui';
import { buildRecipeDetailUrl } from '../../shared/utils/appRoutes';

export interface FavoritesViewProps {
  onSelectRecipe: (recipeId: string) => void;
  onRemoveFavorite?: (recipeId: string) => Promise<boolean>;
  onRestoreFavorite?: (recipeId: string) => Promise<boolean>;
  refreshKey?: number;
  onExploreCatalog: () => void;
  onBackHome?: () => void;
  onFavoritesCountChange?: (count: number) => void;
  onNavigateSpace?: (space: PersonalTabKey) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  onSelectRecipe,
  onRemoveFavorite,
  onRestoreFavorite,
  refreshKey = 0,
  onExploreCatalog,
  onBackHome,
  onFavoritesCountChange,
  onNavigateSpace,
}) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<FavoriteView[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<string>>(() => new Set());
  const [lastRemoved, setLastRemoved] = useState<FavoriteView | null>(null);
  const [undoToastKey, setUndoToastKey] = useState(0);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setItems([]);
      setTotal(0);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    listFavorites(50, 0, controller.signal)
      .then((res) => {
        if (isCancelled || controller.signal.aborted) return;
        setItems(res.items);
        setTotal(res.total);
        onFavoritesCountChange?.(res.total);
      })
      .catch((err: unknown) => {
        if (
          isCancelled ||
          controller.signal.aborted ||
          (err &&
            typeof err === 'object' &&
            (err as { name?: string }).name === 'AbortError')
        ) {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách món ăn yêu thích.'
        );
      })
      .finally(() => {
        if (!isCancelled && !controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [isAuthenticated, user?.id, retryTick, refreshKey, onFavoritesCountChange]);

  const normalizedQuery = normalizeVietnamese(searchQuery);
  const displayedItems = items.filter((item) =>
    normalizeVietnamese(item.recipe.name_vi).includes(normalizedQuery)
  );

  const handleRemoveFavorite = async (recipeId: string) => {
    const removedSnapshot = items.find((item) => item.recipe_id === recipeId) ?? null;
    setRemovingIds((prev) => new Set(prev).add(recipeId));
    setErrorMessage(null);
    try {
      if (onRemoveFavorite) {
        if (!await onRemoveFavorite(recipeId)) return;
      } else {
        await removeFavorite(recipeId);
      }
      const nextTotal = Math.max(0, total - 1);
      setItems((prev) => prev.filter((item) => item.recipe_id !== recipeId));
      if (!onRemoveFavorite) {
        setTotal((count) => Math.max(0, count - 1));
        onFavoritesCountChange?.(nextTotal);
      }
      if (removedSnapshot) {
        setLastRemoved(removedSnapshot);
        setUndoToastKey((n) => n + 1);
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Chưa thể bỏ lưu công thức này. Vui lòng thử lại.'
      );
    } finally {
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(recipeId);
        return next;
      });
    }
  };

  const handleUndoRemoveFavorite = async () => {
    const target = lastRemoved;
    if (!target) return;
    setLastRemoved(null);
    setErrorMessage(null);
    try {
      if (onRestoreFavorite) {
        const ok = await onRestoreFavorite(target.recipe_id);
        if (!ok) return;
      } else {
        await addFavorite(target.recipe_id);
      }
      setItems((prev) =>
        prev.some((i) => i.recipe_id === target.recipe_id)
          ? prev
          : [target, ...prev]
      );
      if (!onRestoreFavorite) {
        setTotal((c) => {
          const next = c + 1;
          onFavoritesCountChange?.(next);
          return next;
        });
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Chưa thể hoàn tác lưu công thức. Vui lòng thử lại.'
      );
    }
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || items.length >= total) return;
    setIsLoadingMore(true);
    setErrorMessage(null);
    try {
      const res = await listFavorites(50, items.length);
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.recipe_id));
        const appended = res.items.filter((i) => !seen.has(i.recipe_id));
        return [...prev, ...appended];
      });
      setTotal(res.total);
      onFavoritesCountChange?.(res.total);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Chưa thể tải thêm món yêu thích.'
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <section data-testid="favorites-guest-prompt" className="py-10">
        <EmptyState
          icon={<Heart className="h-6 w-6" aria-hidden="true" />}
          title="Món ăn yêu thích của bạn"
          description="Đăng nhập để lưu lại những công thức hợp khẩu vị gia đình và mở xem nhanh bất cứ lúc nào."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                data-testid="favorites-open-auth-btn"
                onClick={() => openAuthModal('signin')}
              >
                Đăng nhập ngay
              </Button>
              <Button variant="outline" onClick={onExploreCatalog}>
                Khám phá công thức
              </Button>
            </div>
          }
        />
      </section>
    );
  }

  return (
    <section data-testid="favorites-view">
      <PersonalSpaceLayout
        activeSpace="favorites"
        title="Món ăn yêu thích"
        description={
          total > 0
            ? `Đang lưu ${total} công thức nấu ăn trong sổ tay cá nhân của bạn.`
            : 'Sổ tay lưu các công thức hợp khẩu vị gia đình để mở nấu lại nhanh.'
        }
        favoritesCount={total}
        onNavigateSpace={onNavigateSpace}
        onBackHome={onBackHome}
        headerAction={
          items.length > 0 ? (
            <Button
              variant="outline"
              size="md"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={onExploreCatalog}
            >
              Khám phá thêm món
            </Button>
          ) : undefined
        }
      >
        {items.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="fv-search-control flex min-h-[46px] items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3.5 sm:w-80">
              <Search
                className="h-4 w-4 shrink-0 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm trong món đã lưu"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh trong món đã lưu…"
                className="fv-search-input min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-muted focus:outline-none"
              />
            </label>
            <p role="status" className="text-[13.5px] text-muted tabular-nums">
              Hiển thị {displayedItems.length}/{items.length} món
              {total > items.length ? ` · Tổng ${total} món đã lưu` : ''}
            </p>
          </div>
        )}

        {isLoading && items.length > 0 && <p role="status" className="text-sm text-muted">Đang cập nhật danh sách đã lưu…</p>}
        {errorMessage && (
          <InlineAlert
            tone="danger"
            data-testid="favorites-error-banner"
            action={
              <Button
                size="sm"
                variant="danger"
                onClick={() => setRetryTick((n) => n + 1)}
              >
                Thử lại
              </Button>
            }
          >
            {errorMessage}
          </InlineAlert>
        )}

        {isLoading && items.length === 0 ? (
          <div
            aria-label="Đang tải danh sách yêu thích"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <RecipeCardSkeleton key={idx} />
            ))}
          </div>
        ) : errorMessage && items.length === 0 ? null : items.length === 0 ? (
          <EmptyState
            data-testid="favorites-empty-state"
            icon={<Heart className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có món ăn nào được lưu"
            description="Khi xem công thức hoặc danh sách món ăn, hãy bấm nút Lưu yêu thích để gom vào sổ tay nấu nướng riêng của bạn."
            action={
              <Button variant="primary" onClick={onExploreCatalog}>
                Khám phá thực đơn ngay
              </Button>
            }
          />
        ) : displayedItems.length === 0 ? (
          <EmptyState
            title="Chưa tìm thấy món đã lưu"
            description="Thử một từ khóa khác hoặc xóa tìm kiếm để xem lại toàn bộ danh sách yêu thích."
            action={
              <Button variant="outline" onClick={() => setSearchQuery('')}>
                Xóa tìm kiếm
              </Button>
            }
          />
        ) : (
          <>
            <div
              data-testid="favorites-grid"
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {displayedItems.map((fav) => {
                const recipe = fav.recipe;
                const isRemoving = removingIds.has(fav.recipe_id);
                return (
                  <article
                    key={fav.recipe_id}
                    data-testid={`favorite-card-${recipe.slug}`}
                    className="group relative flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card transition duration-200 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-card-hover"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-warm">
                      <RecipeImage
                        slug={recipe.slug}
                        name={recipe.name_vi}
                        url={recipe.cover_image_url}
                        showPlaceholderLabel={false}
                        className="transition duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        <span className="rounded-chip border border-border/90 bg-surface/95 px-2.5 py-1 text-[12px] font-semibold text-ink shadow-sm">
                          {CUISINE_LABELS[recipe.cuisine_code]}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-chip border border-border/90 bg-surface/95 px-2.5 py-1 text-[12px] font-semibold text-ink tabular-nums shadow-sm">
                          <Clock
                            className="h-3 w-3 text-primary"
                            aria-hidden="true"
                          />
                          <span>{recipe.total_minutes} phút</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <h2 className="line-clamp-2 font-serif text-[19px] font-bold leading-snug text-ink transition group-hover:text-primary">
                          <AppLink
                            href={buildRecipeDetailUrl(recipe.id, 'favorites')}
                            onNavigate={() => onSelectRecipe(recipe.id)}
                            className="text-left after:absolute after:inset-0 after:content-[''] focus:outline-none"
                          >
                            {recipe.name_vi}
                          </AppLink>
                        </h2>
                        <p className="mt-1.5 text-[12.5px] text-muted tabular-nums">
                          Sơ chế {recipe.prep_minutes}p · Nấu{' '}
                          {recipe.cook_minutes}p
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                        <span className="text-[13.5px] font-semibold text-primary">
                          Xem công thức →
                        </span>

                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`remove-favorite-btn-${recipe.slug}`}
                          disabled={isRemoving}
                          aria-label={`Bỏ lưu ${recipe.name_vi}`}
                          leftIcon={
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleRemoveFavorite(fav.recipe_id);
                          }}
                          className="relative z-20 rounded-chip px-2.5 py-1 text-[12.5px] text-muted hover:bg-danger-soft hover:text-danger"
                        >
                          {isRemoving ? 'Đang xóa…' : 'Bỏ lưu'}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {total > items.length && (
              <div className="mt-5 flex justify-center">
                <Button
                  variant="outline"
                  size="md"
                  isLoading={isLoadingMore}
                  disabled={isLoadingMore}
                  onClick={() => void handleLoadMore()}
                >
                  {isLoadingMore
                    ? 'Đang tải thêm…'
                    : `Tải thêm (${total - items.length} món còn lại)`}
                </Button>
              </div>
            )}
          </>
        )}
      </PersonalSpaceLayout>

      <ActionToast
        key={undoToastKey}
        message={
          lastRemoved
            ? `Đã bỏ lưu “${lastRemoved.recipe.name_vi}”.`
            : null
        }
        actionLabel="Hoàn tác"
        onAction={() => void handleUndoRemoveFavorite()}
      />
    </section>
  );
};
