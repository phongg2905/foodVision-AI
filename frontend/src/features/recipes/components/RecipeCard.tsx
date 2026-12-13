import React from 'react';
import { Clock, Heart, Loader2 } from 'lucide-react';
import { RecipeSummary } from '../../../shared/api/types';
import { CUISINE_LABELS } from '../../../shared/utils/cuisineLabels';
import { resolveRecipeCoverUrl } from '../../../shared/utils/recipeCover';
import { RecipeImage } from '../../../shared/components/RecipeImage';
import { AppLink } from '../../../shared/ui';
import {
  buildRecipeDetailUrl,
  DetailReturnSpace,
} from '../../../shared/utils/appRoutes';

export interface RecipeCardProps {
  recipe: RecipeSummary;
  onSelectRecipe?: (recipeId: string) => void;
  detailReturnTab?: DetailReturnSpace;
  headingLevel?: 'h2' | 'h3';
  variant?: 'editorial' | 'compact';
  isFavorited?: boolean;
  isFavoritePending?: boolean;
  onToggleFavorite?: (recipeId: string) => void;
  isGuest?: boolean;
}

const RECIPE_BLURB_BY_SLUG: Record<string, string> = {
  'canh-ca-chua-trung':
    'Canh nóng thanh nhẹ với vân trứng mềm tơi và vị chua dịu từ cà chua chín.',
  'dau-hu-sot-ca-chua':
    'Đậu hũ chiên vàng ngoài giòn trong mềm quyện sốt cà chua sánh đậm đưa cơm.',
  'dau-hu-nhoi-thit-sot-ca':
    'Đậu hũ nhồi thịt băm đậm vị om trong sốt cà chua chín đỏ thơm nức chuẩn cơm nhà.',
  'dau-hu-nhoi-thit-sot-ca-chua':
    'Đậu hũ nhồi thịt băm đậm vị om trong sốt cà chua chín đỏ thơm nức chuẩn cơm nhà.',
  'thit-kho-trung':
    'Thịt ba chỉ kho mềm đậm vị nước mắm truyền thống cùng trứng gà béo bùi.',
  'trung-xao-ca-chua':
    'Trứng gà đảo tơi mềm quyện sốt cà chua mọng ngọt, hoàn thiện nhanh gọn.',
  'mi-y-sot-ca-chua-thit-bam':
    'Sợi mì Ý dai mềm áo đẫm sốt thịt bò băm cà chua ninh thơm kiểu Âu.',
  'bong-cai-xanh-nam-ap-chao-bo-toi':
    'Bông cải xanh giòn ngọt áp chảo cùng nấm tươi và bơ tỏi dậy hương.',
  'burger-bo-pho-mai-kieu-my':
    'Nhân bò băm áp chảo mọng nước phủ phô mai Cheddar tan chảy kẹp bánh mềm.',
  'bap-ngot-khoai-tay-dut-lo-bo-toi':
    'Khoai tây và hạt bắp ngọt đút lò vàng ươm quyện bơ lạt tỏi thơm.',
  'bo-xao-ot-chuong-hanh-tay':
    'Thịt bò áp chảo lửa lớn săn mềm bên ngoài, mọng ngọt bên trong với ớt chuông hành tây.',
  'bap-ngot-ap-chao-bo-toi-kieu-my':
    'Hạt bắp ngọt giòn đảo nhanh cùng bơ tỏi dậy mùi, béo nhẹ làm món ăn kèm.',
  'bo-xao-bong-cai-xanh-nam':
    'Thịt bò thái mỏng xào nhanh tay cùng bông cải xanh giòn và nấm ngọt tự nhiên.',
  'thit-heo-ham-khoai-tay-ca-rot':
    'Thịt heo hầm mềm ngọt nước cùng khoai tây bở bùi và cà rốt thanh dịu.',
  'dua-leo-tron-toi-ot':
    'Dưa leo đập dập trộn tỏi ớt chua ngọt giòn mát, giải ngấy cho bữa cơm gia đình.',
  'rau-muong-xao-toi':
    'Rau muống xanh giòn xào lửa lớn dậy mùi tỏi phi thơm nức chuẩn cơm nhà.',
  'bap-cai-xao-nam-toi':
    'Bắp cải ngọt dịu đảo nhanh cùng nấm tươi và tỏi thơm thanh đạm dễ ăn.',
  'tom-rang-hanh-toi':
    'Tôm săn chắc áo vị mặn ngọt hài hòa cùng hành lá và tỏi phi thơm.',
  'ga-xao-sa-ot':
    'Thịt gà xào săn thấm đẫm hương sả băm và vị cay ấm đưa cơm.',
  'ca-chua-nhoi-thit-sot-trung':
    'Cà chua chín mềm nhồi nhân thịt đậm đà quyện nước sốt sánh mịn.',
  'ga-hap-sa':
    'Thịt gà hấp giữ trọn vị ngọt tự nhiên cùng hương sả đập dập thanh nhẹ.',
  'ga-kho-sa-nghe':
    'Thịt gà kho vàng ươm sắc nghệ tươi và sả thơm, đậm đà cho bữa chính.',
  'ca-kho-gung':
    'Cá kho thấm vị nước màu truyền thống kết hợp gừng thái sợi ấm bụng.',
};

function formatPrepCookSummary(
  prepMinutes: number,
  cookMinutes: number,
  totalMinutes: number
): string {
  if (prepMinutes > 0 && cookMinutes > 0) {
    return `Sơ chế ${prepMinutes}p · Nấu ${cookMinutes}p`;
  }
  if (prepMinutes > 0 && cookMinutes === 0) {
    return `Sơ chế ${prepMinutes}p · Không cần nấu`;
  }
  if (prepMinutes === 0 && cookMinutes > 0) {
    return `Nấu ${cookMinutes}p`;
  }
  return `Hoàn thiện ${totalMinutes}p`;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  onSelectRecipe,
  detailReturnTab = 'recipes',
  headingLevel = 'h3',
  variant = 'editorial',
  isFavorited = false,
  isFavoritePending = false,
  onToggleFavorite,
  isGuest = false,
}) => {
  const HeadingTag = headingLevel;
  const authenticBlurb = RECIPE_BLURB_BY_SLUG[recipe.slug];
  const timeBreakdown = formatPrepCookSummary(
    recipe.prep_minutes,
    recipe.cook_minutes,
    recipe.total_minutes
  );
  const favoriteTitle = isFavorited
    ? 'Bỏ khỏi món yêu thích'
    : isGuest
      ? 'Đăng nhập để lưu món yêu thích'
      : 'Lưu vào món yêu thích';

  if (variant === 'compact') {
    const hasRealPhoto = Boolean(
      resolveRecipeCoverUrl(recipe.slug, recipe.cover_image_url)
    );

    return (
      <article
        data-testid={`recipe-card-${recipe.slug}`}
        className="group relative flex flex-col justify-between rounded-card border border-border bg-surface p-4 shadow-card transition duration-200 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-card-hover"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="rounded-chip border border-border bg-canvas px-2.5 py-0.5 text-[12px] font-semibold text-ink">
              {CUISINE_LABELS[recipe.cuisine_code]}
            </span>
            <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink tabular-nums">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{recipe.total_minutes} phút</span>
            </span>
          </div>

          {onToggleFavorite && (
            <button
              type="button"
              aria-pressed={isFavorited}
              aria-busy={isFavoritePending}
              disabled={isFavoritePending}
              title={favoriteTitle}
              aria-label={
                isFavorited
                  ? `Bỏ lưu yêu thích ${recipe.name_vi}`
                  : `Lưu yêu thích ${recipe.name_vi}`
              }
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(recipe.id);
              }}
              className={`relative z-20 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition sm:h-9 sm:w-9 ${
                isFavorited
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-canvas text-muted hover:border-primary hover:text-primary'
              }`}
            >
              {isFavoritePending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Heart
                  className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              )}
            </button>
          )}
        </div>

        <div className="mt-2.5 flex flex-1 items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <HeadingTag className="line-clamp-2 font-serif text-[18px] font-bold leading-snug text-ink transition group-hover:text-primary">
              {onSelectRecipe ? (
                <AppLink
                  href={buildRecipeDetailUrl(recipe.id, detailReturnTab)}
                  data-testid={`open-recipe-${recipe.slug}`}
                  onNavigate={() => onSelectRecipe(recipe.id)}
                  className="text-left after:absolute after:inset-0 after:content-[''] focus:outline-none"
                >
                  {recipe.name_vi}
                </AppLink>
              ) : (
                recipe.name_vi
              )}
            </HeadingTag>

            <p className="mt-1.5 text-[12.5px] font-medium text-muted tabular-nums">
              {timeBreakdown}
            </p>

            {authenticBlurb && (
              <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
                {authenticBlurb}
              </p>
            )}
          </div>

          {hasRealPhoto && (
            <div className="h-[66px] w-[88px] shrink-0 overflow-hidden rounded-control-sm border border-border bg-warm">
              <RecipeImage
                slug={recipe.slug}
                name={recipe.name_vi}
                url={recipe.cover_image_url}
                compact
                showCredit={false}
                className="transition duration-300 group-hover:scale-105"
              />
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid={`recipe-card-${recipe.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card transition duration-200 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 hover:-translate-y-0.5 hover:border-border-hover hover:shadow-card-hover"
    >
      {/* Khung ảnh chữ nhật 4:3 chuẩn Editorial, sạch không dải credit đè */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-warm">
        <RecipeImage
          slug={recipe.slug}
          name={recipe.name_vi}
          url={recipe.cover_image_url}
          showCredit={false}
          showPlaceholderLabel={false}
          className="transition duration-300 group-hover:scale-[1.03]"
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-chip border border-border/90 bg-surface/95 px-2.5 py-1 text-[12px] font-semibold text-ink shadow-sm">
            {CUISINE_LABELS[recipe.cuisine_code]}
          </span>

          <span className="inline-flex items-center gap-1 rounded-chip border border-border/90 bg-surface/95 px-2.5 py-1 text-[12px] font-semibold text-ink tabular-nums shadow-sm">
            <Clock className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>{recipe.total_minutes} phút</span>
          </span>
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            aria-pressed={isFavorited}
            aria-busy={isFavoritePending}
            disabled={isFavoritePending}
            title={favoriteTitle}
            aria-label={
              isFavorited
                ? `Bỏ lưu yêu thích ${recipe.name_vi}`
                : `Lưu yêu thích ${recipe.name_vi}`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(recipe.id);
            }}
            className={`absolute bottom-2.5 right-2.5 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition sm:h-10 sm:w-10 ${
              isFavorited
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface/95 text-muted hover:border-primary hover:text-primary'
            }`}
          >
            {isFavoritePending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Heart
                className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            )}
          </button>
        )}
      </div>

      {/* Thân thẻ gọn sáng, không lặp thời gian hay nút Xem công thức trên mọi thẻ */}
      <div className="flex flex-1 flex-col p-4">
        <HeadingTag className="line-clamp-2 font-serif text-[18.5px] font-bold leading-snug text-ink transition group-hover:text-primary">
          {onSelectRecipe ? (
            <AppLink
              href={buildRecipeDetailUrl(recipe.id, detailReturnTab)}
              data-testid={`open-recipe-${recipe.slug}`}
              onNavigate={() => onSelectRecipe(recipe.id)}
              className="text-left after:absolute after:inset-0 after:content-[''] focus:outline-none"
            >
              {recipe.name_vi}
            </AppLink>
          ) : (
            recipe.name_vi
          )}
        </HeadingTag>

        {authenticBlurb ? (
          <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
            {authenticBlurb}
          </p>
        ) : (
          <p className="mt-1.5 text-[12.5px] font-medium text-muted tabular-nums">
            {timeBreakdown}
          </p>
        )}
      </div>
    </article>
  );
};
