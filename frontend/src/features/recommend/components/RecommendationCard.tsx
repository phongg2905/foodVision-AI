import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { resolveIngredientNameById } from '../../../shared/utils/ingredientLookup';
import {
  Ingredient,
  RecommendationItem,
} from '../../../shared/api/types';
import { CUISINE_LABELS } from '../../../shared/utils/cuisineLabels';
import { formatScoreValue } from '../../../shared/utils/formatters';
import { RecipeImage } from '../../../shared/components/RecipeImage';
import { AppLink } from '../../../shared/ui';
import { buildRecipeDetailUrl } from '../../../shared/utils/appRoutes';

export interface RecommendationCardProps {
  item: RecommendationItem;
  knownIngredients: Ingredient[];
  onSelectRecipe: (recipeId: string, item: RecommendationItem) => void;
  /** Hiển thị thẻ ngang nổi bật khi chỉ có 1 món nấu ngay được */
  featured?: boolean;
  /** Hiển thị ảnh dạng thumbnail gọn để giữ chiều cao đồng đều ở lưới thiếu nguyên liệu */
  compactMedia?: boolean;
  /** Nhãn trạng thái ngắn gọn cho lưới 3 cột trong Studio để không bị cắt chữ */
  compactBadge?: boolean;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  item,
  knownIngredients,
  onSelectRecipe,
  featured = false,
  compactMedia = false,
  compactBadge = false,
}) => {
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const popoverWrapperRef = useRef<HTMLDivElement | null>(null);
  const scoreTriggerRef = useRef<HTMLButtonElement | null>(null);

  const { recipe } = item;
  const isReady = item.availability === 'ready';
  const roundedScore = Math.round(item.score);
  const useFullPhoto = !compactMedia;
  const useHorizontalFeatured = featured && useFullPhoto;

  const missingNames = item.missing_required_ingredient_ids.map((id) =>
    resolveIngredientNameById(id, knownIngredients)
  );
  const matchedNames = item.matched_ingredient_ids
    .map((id) => resolveIngredientNameById(id, knownIngredients))
    .slice(0, 4);

  useEffect(() => {
    if (!showScoreBreakdown) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        popoverWrapperRef.current &&
        !popoverWrapperRef.current.contains(e.target as Node)
      ) {
        setShowScoreBreakdown(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowScoreBreakdown(false);
        scoreTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showScoreBreakdown]);

  return (
    <article
      data-testid={`recommendation-card-${recipe.slug}`}
      className={`group relative flex rounded-card border bg-surface shadow-card transition-[border-color,box-shadow] duration-200 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 hover:shadow-card-hover ${
        useHorizontalFeatured ? 'flex-col sm:grid sm:grid-cols-12' : 'flex-col'
      } ${showScoreBreakdown ? 'z-dropdown' : ''} ${
        isReady
          ? 'border-olive-border hover:border-olive-hover'
          : 'border-border hover:border-border-hover'
      }`}
    >
      {/* Khung ảnh 4:3 sạch sẽ trên thẻ nấu ngay (không lặp phút, không dải credit đen) */}
      {useFullPhoto && (
        <div
          className={`relative aspect-[4/3] w-full overflow-hidden bg-warm ${
            useHorizontalFeatured
              ? 'rounded-t-[15px] border-b border-border sm:col-span-5 sm:h-full sm:rounded-l-[15px] sm:rounded-tr-none sm:border-b-0 sm:border-r'
              : 'rounded-t-[15px] border-b border-border'
          }`}
        >
          <RecipeImage
            slug={recipe.slug}
            name={recipe.name_vi}
            url={recipe.cover_image_url}
            showCredit={false}
            showPlaceholderLabel={false}
            className="transition duration-300 group-hover:scale-[1.03]"
          />
        </div>
      )}

      {/* Thân thẻ — Tên món đặt ưu tiên cao nhất, nút điểm gọn 1 dòng không rớt hàng */}
      <div
        className={`flex flex-1 flex-col justify-between p-4 ${
          useHorizontalFeatured ? 'sm:col-span-7 sm:p-5' : 'sm:p-4'
        }`}
      >
        <div>
          <div
            ref={popoverWrapperRef}
            className="relative flex items-center justify-between gap-2"
          >
            <span
              data-testid={`availability-badge-${recipe.slug}`}
              title={
                isReady
                  ? 'Đủ loại nguyên liệu bắt buộc — kiểm tra lại định lượng trước khi nấu'
                  : undefined
              }
              className={`inline-flex min-w-0 items-center gap-1 rounded-chip border px-2 py-0.5 text-[12px] font-semibold ${
                isReady
                  ? 'border-olive-border bg-olive-soft text-olive-deep'
                  : 'border-warning-border bg-warning-soft text-warning'
              }`}
            >
              {isReady ? (
                <>
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-olive"
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">
                    {compactBadge ? 'Nấu ngay' : 'Đủ loại nguyên liệu'}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle
                    className="h-3.5 w-3.5 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <span
                    aria-label={`Thiếu ${missingNames.length} nguyên liệu`}
                    className="whitespace-nowrap"
                  >
                    Thiếu {missingNames.length}
                  </span>
                </>
              )}
            </span>

            <div className="z-20 shrink-0">
              <button
                type="button"
                ref={scoreTriggerRef}
                aria-label={`Điểm phù hợp ${roundedScore} trên 100 của ${recipe.name_vi}. Bấm xem 4 tiêu chí`}
                aria-controls={`score-detail-${recipe.id}`}
                data-testid={`recommendation-score-${recipe.slug}`}
                aria-expanded={showScoreBreakdown}
                title="Điểm tổng hợp 4 tiêu chí (bấm xem chi tiết)"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowScoreBreakdown((prev) => !prev);
                }}
                className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-chip border border-border-strong/70 bg-canvas px-2.5 py-0.5 text-[12px] font-semibold text-ink tabular-nums transition hover:border-primary hover:text-primary sm:min-h-[30px]"
              >
                <SlidersHorizontal
                  className="h-3 w-3 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <span>{roundedScore}/100</span>
              </button>
            </div>

            <div
              id={`score-detail-${recipe.id}`}
              hidden={!showScoreBreakdown}
              data-testid={`score-xai-${recipe.slug}`}
              className={
                showScoreBreakdown
                  ? 'absolute inset-x-0 top-full z-dropdown mt-2 max-w-full rounded-panel border border-border-strong bg-surface p-3.5 text-[12.5px] text-ink shadow-popover'
                  : 'sr-only'
              }
            >
              <p className="font-serif text-[15px] font-bold text-ink">
                Điểm phù hợp: {roundedScore}/100
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-muted">
                Xếp hạng theo 4 tiêu chí (không phải % nguyên liệu sẵn có):
              </p>
              {item.explanation_vi && (
                <p className="mt-2 leading-relaxed text-ink">{item.explanation_vi}</p>
              )}
              <dl className="mt-2.5 divide-y divide-border tabular-nums">
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="text-muted">Độ phủ nguyên liệu bắt buộc</dt>
                  <dd className="shrink-0 font-semibold text-ink">
                    {formatScoreValue(item.score_contributions.C)}/50
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="text-muted">Khớp nguyên liệu chính</dt>
                  <dd className="shrink-0 font-semibold text-ink">
                    {formatScoreValue(item.score_contributions.G)}/25
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="text-muted">Thời gian ưu tiên</dt>
                  <dd className="shrink-0 font-semibold text-ink">
                    {formatScoreValue(item.score_contributions.T)}/15
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="text-muted">Khẩu vị yêu thích</dt>
                  <dd className="shrink-0 font-semibold text-ink">
                    {formatScoreValue(item.score_contributions.P)}/10
                  </dd>
                </div>
                {item.personalization_breakdown && (
                  <div data-testid={'score-xai-lr-' + recipe.slug} className="flex justify-between gap-2 py-1.5">
                    <dt className="text-muted">Điều chỉnh theo khẩu vị</dt>
                    <dd className="font-semibold text-ink">
                      {item.personalization_breakdown.lr_delta >= 0 ? '+' : ''}
                      {formatScoreValue(item.personalization_breakdown.lr_delta)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          <div>
            <h3
              className={`mt-2.5 line-clamp-2 font-serif font-bold leading-snug text-ink transition group-hover:text-primary ${
                useHorizontalFeatured ? 'text-[18.5px] sm:text-[21px]' : 'text-[17.5px]'
              }`}
            >
              <AppLink
                href={buildRecipeDetailUrl(recipe.id, 'kitchen')}
                data-testid={`view-recipe-detail-${recipe.slug}`}
                onNavigate={() => onSelectRecipe(recipe.id, item)}
                className="text-left after:absolute after:inset-0 after:content-[''] focus:outline-none"
              >
                {recipe.name_vi}
              </AppLink>
            </h3>

            <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-muted tabular-nums">
              <span>{CUISINE_LABELS[recipe.cuisine_code]}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-primary" aria-hidden="true" />
                <span>{recipe.total_minutes} phút</span>
              </span>
            </p>
          </div>

          {!compactMedia && matchedNames.length > 0 && (
            <p className="mt-2.5 text-[13px] leading-relaxed text-olive-deep">
              <span className="font-semibold">Đã khớp: </span>
              {matchedNames.join(', ')}
              {item.matched_ingredient_ids.length > matchedNames.length
                ? ` (+${item.matched_ingredient_ids.length - matchedNames.length})`
                : ''}
            </p>
          )}

          {item.substitution_notes?.map((note) => (
            <p key={note} data-testid={'substitution-note-' + recipe.slug} className="mt-2 text-sm text-olive-deep">{note}</p>
          ))}
          {missingNames.length > 0 && (
            <div
              data-testid={`missing-ingredients-${recipe.slug}`}
              className="mt-2.5 rounded-chip bg-warning-soft px-2.5 py-1.5 text-[12.5px] leading-relaxed text-warning"
            >
              <span className="font-semibold">{item.reasoning_status === 'MISSING_CONFIRMED' ? 'Đã báo hết: ' : 'Cần thêm: '}</span>
              {missingNames.join(', ')}.
            </div>
          )}
        </div>

        {useHorizontalFeatured && (
          <div className="mt-3.5 flex items-center justify-between gap-1.5 border-t border-border pt-2.5 text-[13.5px] font-semibold text-primary transition group-hover:text-primary-hover">
            <span>Xem cách làm</span>
            <span
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </div>
        )}
      </div>
    </article>
  );
};
