import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { listRecipes } from '../../shared/api/recipesApi';
import {
  CuisineCode,
  MaxDurationFilter,
  RecipeSummary,
} from '../../shared/api/types';
import {
  AppLink,
  Button,
  EmptyState,
  InlineAlert,
  RecipeCardSkeleton,
} from '../../shared/ui';
import { buildCatalogUrl } from '../../shared/utils/appRoutes';
import { resolveRecipeCoverUrl } from '../../shared/utils/recipeCover';
import { NewtasteHero } from './components/NewtasteHero';
import { RecipeCard } from './components/RecipeCard';

export interface HomeCategoryShortcut {
  cuisine?: CuisineCode | null;
  maxMinutes?: MaxDurationFilter;
  query?: string;
}

export interface HomeViewProps {
  onOpenRecipesPage: (preset?: HomeCategoryShortcut) => void;
  onOpenKitchen: () => void;
  onOpenCamera?: () => void;
  onOpenPreferences?: () => void;
  onApplyStarterSlugs?: (slugs: string[]) => void;
  onSelectRecipe: (recipeId: string) => void;
  favoriteRecipeIds?: Set<string>;
  pendingFavoriteIds?: Set<string>;
  isFavoriteStateLoading?: boolean;
  onToggleFavorite?: (recipeId: string) => void;
}

interface CategoryCardItem {
  id: string;
  title: string;
  imageUrl: string;
  preset: HomeCategoryShortcut;
}

const EDITORIAL_CATEGORIES: readonly CategoryCardItem[] = [
  {
    id: 'quick-easy',
    title: 'Bữa Nhanh ≤ 15 Phút',
    imageUrl: '/recipes/canh-ca-chua-trung.jpg',
    preset: { maxMinutes: 15, cuisine: null, query: '' },
  },
  {
    id: 'healthy-veggie',
    title: 'Bữa Cơm Đủ Vị ≤ 30 Phút',
    imageUrl: '/recipes/dau-hu-sot-ca-chua.jpg',
    preset: { maxMinutes: 30, cuisine: null, query: '' },
  },
  {
    id: 'vietnamese-home',
    title: 'Cơm Nhà Món Việt',
    imageUrl: '/recipes/dau-hu-nhoi-thit-sot-ca-chua.jpg',
    preset: { maxMinutes: null, cuisine: 'VN', query: '' },
  },
  {
    id: 'western-fusion',
    title: 'Đổi Vị Món Âu',
    imageUrl: '/recipes/bo-xao-ot-chuong-hanh-tay.jpg',
    preset: { maxMinutes: null, cuisine: 'EU', query: '' },
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenRecipesPage,
  onOpenKitchen,
  onSelectRecipe,
  favoriteRecipeIds,
  pendingFavoriteIds,
  isFavoriteStateLoading = false,
  onToggleFavorite,
}) => {
  const [specialRecipes, setSpecialRecipes] = useState<RecipeSummary[]>([]);
  const [totalRecipes, setTotalRecipes] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState<number>(0);

  useEffect(() => {
    let isCancelled = false;
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    const loadFeatured = async () => {
      try {
        const firstPage = await listRecipes(
          { limit: 50, offset: 0 },
          controller.signal
        );
        if (isCancelled) return;

        let pool = firstPage.items;
        const hasRealPhoto = (item: RecipeSummary) =>
          Boolean(resolveRecipeCoverUrl(item.slug, item.cover_image_url));

        if (pool.filter(hasRealPhoto).length < 4 && firstPage.total > pool.length) {
          const secondPage = await listRecipes(
            { limit: 50, offset: 50 },
            controller.signal
          );
          if (isCancelled) return;
          pool = [...pool, ...secondPage.items];
        }

        const prioritized = [
          ...pool.filter(hasRealPhoto),
          ...pool.filter((item) => !hasRealPhoto(item)),
        ].slice(0, 4);

        setSpecialRecipes(prioritized);
        setTotalRecipes(firstPage.total);
      } catch (err: unknown) {
        if (isCancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Chưa tải được danh sách công thức nổi bật.'
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadFeatured();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [retryTick]);

  return (
    <div data-testid="home-view" className="space-y-9 pb-4 sm:space-y-14">
      {/* PHÂN ĐOẠN 1: HERO ĐẦU TRANG */}
      <NewtasteHero
        onOpenKitchen={onOpenKitchen}
        onExploreRecipes={() => onOpenRecipesPage()}
      />

      {/* PHÂN ĐOẠN 2: CÔNG THỨC KIỂM DUYỆT (LƯỚI CHỮ NHẬT 4/3/2/1) */}
      <section
        id="popular-recipes"
        aria-label="Công thức đặc biệt cho bạn"
        className="space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-[24px] font-bold tracking-tight text-ink sm:text-[32px]">
            Khám Phá Công Thức
          </h2>

          <Button
            variant="outline"
            size="md"
            data-testid="home-view-all-recipes-btn"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            onClick={() => onOpenRecipesPage()}
            className="hover:border-primary hover:text-primary"
          >
            Xem tất cả công thức
            {totalRecipes > 0 ? ` (${totalRecipes})` : ''}
          </Button>
        </div>

        {errorMessage && (
          <InlineAlert
            tone="danger"
            action={
              <Button
                variant="danger"
                size="sm"
                onClick={() => setRetryTick((n) => n + 1)}
              >
                Thử lại
              </Button>
            }
          >
            {errorMessage}
          </InlineAlert>
        )}

        {isLoading && specialRecipes.length > 0 && <p role="status" className="text-sm text-muted">Đang cập nhật công thức…</p>}
        {isLoading && specialRecipes.length === 0 ? (
          <div
            aria-label="Đang tải công thức đặc biệt"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <RecipeCardSkeleton key={index} />
            ))}
          </div>
        ) : !errorMessage && specialRecipes.length === 0 ? (
          <EmptyState
            title="Chưa có công thức để khám phá"
            description="Bạn có thể nhập nguyên liệu trong tủ bếp để bắt đầu tìm món."
            action={
              <Button variant="primary" onClick={onOpenKitchen}>
                Tìm món từ tủ bếp
              </Button>
            }
          />
        ) : (
          <div
            aria-busy={isLoading}
            data-testid="recipe-catalog-grid"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {specialRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                detailReturnTab="home"
                onSelectRecipe={onSelectRecipe}
                isFavorited={favoriteRecipeIds?.has(recipe.id)}
                isFavoritePending={isFavoriteStateLoading || pendingFavoriteIds?.has(recipe.id)}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>

      {/* PHÂN ĐOẠN 3: KHÁM PHÁ THEO NHÓM MÓN (2x2 TRÊN MOBILE, 4 CỘT TRÊN DESKTOP) */}
      <section
        aria-label="Khám phá theo nhóm món"
        data-testid="home-more-recipes-categories"
        className="space-y-5"
      >
        <h2 className="font-serif text-[24px] font-bold tracking-tight text-ink sm:text-[30px]">
          Khám Phá Theo Nhóm Món
        </h2>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {EDITORIAL_CATEGORIES.map((cat) => (
            <AppLink
              key={cat.id}
              href={buildCatalogUrl({
                query: cat.preset.query,
                cuisine: cat.preset.cuisine,
                maxMinutes: cat.preset.maxMinutes,
              })}
              data-testid={`home-category-plate-${cat.id}`}
              onNavigate={() => onOpenRecipesPage(cat.preset)}
              className="group flex flex-col overflow-hidden rounded-card border border-border bg-surface text-left shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-card-hover"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-warm">
                <img
                  src={cat.imageUrl}
                  alt={cat.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3 sm:p-4">
                <h3 className="font-serif text-[16px] font-bold leading-snug text-ink transition group-hover:text-primary sm:text-[18.5px]">
                  {cat.title}
                </h3>
              </div>
            </AppLink>
          ))}
        </div>
      </section>
    </div>
  );
};
