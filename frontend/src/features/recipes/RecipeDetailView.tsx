import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Heart,
  Minus,
  Plus,
  Send,
  Star,
} from 'lucide-react';
import {
  PORTION_SCALING_WARNING_VI,
  getRecipeById,
} from '../../shared/api/recipesApi';
import {
  CuisineCode,
  RecommendationItem,
  RecipeDetail,
  RecipeIngredientView,
} from '../../shared/api/types';
import { submitRecipeFeedback } from '../../shared/api/userFeaturesApi';
import { BotanicalDecor } from '../../shared/components/BotanicalDecor';
import { formatScoreValue } from '../../shared/utils/formatters';
import { resolveRecipeCoverUrl } from '../../shared/utils/recipeCover';
import { useAuth } from '../auth/AuthContext';

export interface RecipeDetailViewProps {
  recipeId: string;
  backLabel: string;
  recommendationContext?: RecommendationItem;
  onBack: () => void;
  onOpenAuthModal?: () => void;
}

const CUISINE_BADGE_MAP: Record<CuisineCode, string> = {
  VN: 'Món Việt',
  EU: 'Món Âu',
  US: 'Món Mỹ',
};

const SERVINGS_OPTIONS = Array.from({ length: 20 }, (_, idx) => idx + 1);

const MANDATORY_NUTRITION_DISCLAIMER =
  'Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu (ước tính khi có khối lượng chuẩn), không suy diễn từ ảnh chụp, không thay thế tư vấn y tế và người dùng cần tự kiểm tra thành phần dị ứng thực phẩm.';

function isSafeHttpUrl(rawUrl: string | null | undefined): rawUrl is string {
  if (!rawUrl) return false;
  return /^https?:\/\//i.test(rawUrl.trim());
}

function formatNutrientNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return rounded.toFixed(2).replace(/\.?0+$/, '');
}

function renderIngredientQuantity(
  item: RecipeIngredientView,
  baseServings: number,
  currentServings: number
): React.ReactNode {
  const hasGrams = typeof item.grams === 'number' && item.grams > 0;
  const formattedGrams = hasGrams ? `${formatNutrientNumber(item.grams!)}g` : null;
  const rawDisplay = item.display_quantity?.trim() ?? '';
  const isScaled = currentServings !== baseServings;

  if (!hasGrams) {
    return rawDisplay || 'Vừa đủ';
  }

  const normalizedDisplay = rawDisplay.toLowerCase().replace(/\s+/g, '');
  const isPureGramDisplay = /^\d+([.,]\d+)?g$/.test(normalizedDisplay);

  if (!isScaled) {
    if (!rawDisplay || isPureGramDisplay) {
      return formattedGrams;
    }
    return `${rawDisplay} (${formattedGrams})`;
  }

  if (!rawDisplay || isPureGramDisplay) {
    return formattedGrams;
  }

  return (
    <span>
      <strong className="font-semibold text-[#181512]">{formattedGrams}</strong>
      <span className="ml-1.5 text-[12px] font-normal text-[#6B5E52]">
        (chuẩn {baseServings} người: {rawDisplay})
      </span>
    </span>
  );
}

export const RecipeDetailView: React.FC<RecipeDetailViewProps> = ({
  recipeId,
  backLabel,
  recommendationContext,
  onBack,
  onOpenAuthModal,
}) => {
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isScalingServings, setIsScalingServings] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [servingsOverride, setServingsOverride] = useState<{
    forRecipeId: string;
    servings: number;
  } | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(0);
  const [feedbackNote, setFeedbackNote] = useState<string>('');
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const isFavorite = favoriteIds.has(recipeId);

  const handleToggleFavorite = async () => {
    if (!user) {
      onOpenAuthModal?.();
      return;
    }
    await toggleFavorite(recipeId);
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuthModal?.();
      return;
    }
    if (ratingValue < 1 || ratingValue > 5) return;
    setIsSubmittingFeedback(true);
    setFeedbackStatus(null);
    try {
      await submitRecipeFeedback({
        recipe_id: recipeId,
        rating: ratingValue,
        note: feedbackNote.trim() || null,
      });
      setFeedbackStatus(
        ratingValue === 3
          ? 'Đã lưu đánh giá 3 sao (mức trung tính không làm lệch mô hình học máy).'
          : `Đã ghi nhận đánh giá ${ratingValue} sao và cập nhật mô hình cá nhân hóa LR 18 chiều.`
      );
      setFeedbackNote('');
    } catch (err) {
      setFeedbackStatus(
        err instanceof Error ? err.message : 'Không thể gửi đánh giá lúc này.'
      );
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const activeServingsParam =
    servingsOverride?.forRecipeId === recipeId
      ? servingsOverride.servings
      : undefined;

  useEffect(() => {
    let isCancelled = false;
    const controller = new AbortController();
    const isSameLoadedRecipe = recipe?.id === recipeId;

    if (isSameLoadedRecipe && activeServingsParam !== undefined) {
      setIsScalingServings(true);
    } else {
      setIsLoading(true);
      setImageError(false);
    }
    setErrorMessage(null);

    getRecipeById(recipeId, activeServingsParam, controller.signal)
      .then((detail) => {
        if (!isCancelled && !controller.signal.aborted) {
          setRecipe(detail);
        }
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
        setRecipe(null);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Không thể tải thông tin chi tiết công thức.'
        );
      })
      .finally(() => {
        if (!isCancelled && !controller.signal.aborted) {
          setIsLoading(false);
          setIsScalingServings(false);
        }
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId, activeServingsParam, retryTick]);

  const matchedIdSet = new Set(
    recommendationContext?.matched_ingredient_ids ?? []
  );
  const missingIdSet = new Set(
    recommendationContext?.missing_required_ingredient_ids ?? []
  );

  if (isLoading) {
    return (
      <div
        aria-label="Đang tải chi tiết công thức"
        className="space-y-8 py-4"
      >
        <div className="h-8 w-44 animate-pulse rounded-[8px] bg-[#D6C3AE]" />
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-12 w-3/4 animate-pulse rounded-[8px] bg-[#D6C3AE]" />
            <div className="h-20 w-full animate-pulse rounded-[8px] bg-[#DFCDB8]" />
            <div className="h-24 w-full animate-pulse rounded-[8px] bg-[#DFCDB8]" />
          </div>
          <div className="mx-auto aspect-square w-64 animate-pulse rounded-full bg-[#D6C3AE] sm:w-80 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (errorMessage || !recipe) {
    return (
      <div className="space-y-6 py-4">
        <button
          type="button"
          data-testid="recipe-detail-back-btn"
          onClick={onBack}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold text-[#B4490E] transition hover:text-[#181512]"
        >
          <span aria-hidden="true">←</span>
          <span>{backLabel}</span>
        </button>

        <div
          role="alert"
          data-testid="recipe-detail-error"
          className="mx-auto max-w-lg py-10 text-center"
        >
          <h1 className="font-serif text-2xl font-bold text-[#181512]">
            Không tìm thấy công thức món ăn
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#4A4037]">
            {errorMessage ??
              'Công thức không tồn tại hoặc chưa được xuất bản công khai.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[40px] items-center rounded-full bg-[#B4490E] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#963B0A]"
            >
              {backLabel}
            </button>
            <button
              type="button"
              onClick={() => setRetryTick((n) => n + 1)}
              className="inline-flex min-h-[40px] items-center rounded-full bg-[#FFF8F0] px-4 py-2 text-xs font-semibold text-[#181512] transition hover:bg-[#F5EADF]"
            >
              Thử lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  const baseServings =
    typeof recipe.base_servings === 'number' && recipe.base_servings > 0
      ? recipe.base_servings
      : 2;
  const currentServings =
    activeServingsParam ??
    (typeof recipe.servings === 'number' && recipe.servings > 0
      ? recipe.servings
      : baseServings);
  const isPortionScaled = currentServings !== baseServings;

  const handleChangeServings = (nextServings: number) => {
    const clamped = Math.min(Math.max(Math.round(nextServings), 1), 20);
    setServingsOverride({ forRecipeId: recipeId, servings: clamped });
  };

  const sortedIngredients = [...recipe.ingredients].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const mainIngredients = sortedIngredients.filter(
    (item) => item.category !== 'pantry'
  );
  const pantryIngredients = sortedIngredients.filter(
    (item) => item.category === 'pantry'
  );
  const sortedSteps = [...recipe.steps].sort((a, b) => a.step_no - b.step_no);

  const recipeTags = [
    CUISINE_BADGE_MAP[recipe.cuisine_code],
    `Hoàn thiện ${recipe.total_minutes} phút`,
    ...recipe.nutrition_evidence.map((ev) => ev.tag.name_vi),
  ];

  const usdaNutrition = recipe.usda_nutrition ?? null;

  return (
    <article
      data-testid={`recipe-detail-view-${recipe.slug}`}
      className="space-y-9 py-2"
    >
      {/* Hàng quay lại tối giản trên mặt giấy */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CDB9A2]/80 pb-3">
        <button
          type="button"
          data-testid="recipe-detail-back-btn"
          onClick={onBack}
          className="inline-flex min-h-[38px] items-center gap-1.5 text-[13.5px] font-semibold text-[#B4490E] transition hover:text-[#181512]"
        >
          <span aria-hidden="true">←</span>
          <span>{backLabel}</span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="recipe-favorite-toggle"
            onClick={handleToggleFavorite}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
              isFavorite
                ? 'bg-[#B4490E] text-white'
                : 'border border-[#CDB9A2] bg-[#FFF8F0] text-[#3B3027] hover:border-[#B4490E] hover:text-[#B4490E]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isFavorite ? 'Đã yêu thích' : 'Lưu yêu thích'}</span>
          </button>

          <span className="rounded-full bg-[#EFE2D2] px-3.5 py-1 text-xs font-semibold text-[#3B3027]">
            {CUISINE_BADGE_MAP[recipe.cuisine_code]}
          </span>
        </div>
      </div>

      {/* HERO 2 CỘT MẶT GIẤY MỞ — ĐỒNG BỘ BẢNG MÀU ÊM DỊU */}
      <section
        aria-label="Tổng quan món ăn"
        className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
      >
        <div className="space-y-6 lg:col-span-7">
          <div>
            <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-[#181512] sm:text-4xl lg:text-[42px]">
              {recipe.name_vi}
            </h1>

            {recipe.description && (
              <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[#4A4037]">
                {recipe.description}
              </p>
            )}
          </div>

          <div
            data-testid="recipe-time-strip"
            className="grid grid-cols-2 border-y border-[#BDA992]/80 py-2 sm:grid-cols-4 sm:divide-x sm:divide-[#BDA992] sm:border-y-0 sm:py-1"
          >
            <div className="border-b border-r border-[#BDA992]/70 px-3 py-3 text-center sm:border-b-0 sm:border-r-0 sm:py-0 sm:first:pl-0">
              <span className="block font-serif text-3xl font-bold text-[#181512] tabular-nums sm:text-[34px]">
                {recipe.ingredients.length}
              </span>
              <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#595047]">
                NGUYÊN LIỆU
              </span>
            </div>

            <div className="border-b border-[#BDA992]/70 px-3 py-3 text-center sm:border-b-0 sm:py-0">
              <span className="block font-serif text-3xl font-bold text-[#181512] tabular-nums sm:text-[34px]">
                {recipe.prep_minutes}
              </span>
              <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#595047]">
                PHÚT SƠ CHẾ
              </span>
            </div>

            <div className="border-r border-[#BDA992]/70 px-3 py-3 text-center sm:border-b-0 sm:py-0">
              <span className="block font-serif text-3xl font-bold text-[#181512] tabular-nums sm:text-[34px]">
                {recipe.cook_minutes}
              </span>
              <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#595047]">
                PHÚT NẤU
              </span>
            </div>

            <div className="px-3 py-3 text-center sm:py-0">
              <span className="block font-serif text-3xl font-bold text-[#B4490E] tabular-nums sm:text-[34px]">
                {recipe.total_minutes}
              </span>
              <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#B4490E]">
                TỔNG PHÚT
              </span>
            </div>
          </div>

          <p
            data-testid="cook-time-br05-note"
            className="text-[12.5px] leading-relaxed text-[#595047]"
          >
            Thời gian nấu đã bao gồm cả thời gian ướp và chờ chế biến (nếu công
            thức có bước ướp).
          </p>

          {/* BỘ CHỌN KHẨU PHẦN (1..20 NGƯỜI) TRÊN MẶT GIẤY MỞ (F5 - TP 10) */}
          <div
            data-testid="portion-scaling-bar"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CDB9A2]/80 pt-4"
          >
            <div>
              <span className="text-[13.5px] font-semibold text-[#181512]">
                Khẩu phần chế biến
              </span>
              <span className="ml-2 text-[12.5px] text-[#595047]">
                (công thức gốc {baseServings} người)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-[#C6B199] bg-[#FFF8F0]">
                <button
                  type="button"
                  data-testid="servings-decrease-btn"
                  aria-label="Giảm khẩu phần"
                  disabled={currentServings <= 1 || isScalingServings}
                  onClick={() => handleChangeServings(currentServings - 1)}
                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-l-full text-[#3B3027] transition hover:bg-[#F4E7D7] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <div className="relative inline-flex items-center border-x border-[#E2D3C1]">
                  <select
                    aria-label="Chọn số khẩu phần"
                    data-testid="servings-selector"
                    value={currentServings}
                    disabled={isScalingServings}
                    onChange={(e) =>
                      handleChangeServings(Number(e.target.value))
                    }
                    className="h-[34px] cursor-pointer appearance-none bg-transparent pl-3 pr-6 text-[13px] font-semibold tabular-nums text-[#181512] focus:outline-none"
                  >
                    {SERVINGS_OPTIONS.map((num) => (
                      <option key={num} value={num}>
                        {num} người
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-[#595047]"
                    aria-hidden="true"
                  />
                </div>

                <button
                  type="button"
                  data-testid="servings-increase-btn"
                  aria-label="Tăng khẩu phần"
                  disabled={currentServings >= 20 || isScalingServings}
                  onClick={() => handleChangeServings(currentServings + 1)}
                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-r-full text-[#3B3027] transition hover:bg-[#F4E7D7] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {isPortionScaled && (
                <button
                  type="button"
                  data-testid="servings-reset-btn"
                  onClick={() => setServingsOverride(null)}
                  className="text-[12px] font-semibold text-[#B4490E] hover:underline"
                >
                  Về {baseServings} người
                </button>
              )}
            </div>
          </div>

          {!usdaNutrition && isPortionScaled && (
            <p
              data-testid="portion-scaling-warning"
              className="text-[12.5px] italic leading-relaxed text-[#8F3708]"
            >
              {PORTION_SCALING_WARNING_VI}
            </p>
          )}

          {recommendationContext && (
            <div
              data-testid="detail-recommendation-summary"
              className="border-y border-[#BDA992]/80 py-4 text-[13px] text-[#181512]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-serif text-[18px] font-bold text-[#181512]">
                  Độ phù hợp với tủ bếp:{' '}
                  <span className="text-[#B4490E] tabular-nums">
                    {formatScoreValue(recommendationContext.score)}/100 điểm
                  </span>
                </span>
                <span className="text-[12.5px] font-medium text-[#595047]">
                  {recommendationContext.availability === 'ready'
                    ? 'Đủ nguyên liệu nấu ngay'
                    : `Cần chuẩn bị thêm ${recommendationContext.missing_required_ingredient_ids.length} nguyên liệu`}
                </span>
              </div>

              <p className="mt-1 text-[13px] leading-relaxed text-[#4A4037]">
                {recommendationContext.explanation_vi}
              </p>

              {/* Dải chữ tạp chí kẻ mảnh mở trên mặt giấy (không đóng hộp, không thanh màu) */}
              <div
                data-testid="detail-xai-breakdown-grid"
                className="mt-3.5 grid grid-cols-2 border-t border-[#CDB9A2]/70 pt-3 tabular-nums sm:grid-cols-4 sm:divide-x sm:divide-[#BDA992]/80"
              >
                {[
                  {
                    key: 'C',
                    label: 'NGUYÊN LIỆU SẴN CÓ',
                    val: recommendationContext.score_contributions.C,
                    max: 50,
                  },
                  {
                    key: 'G',
                    label: 'NGUYÊN LIỆU CHÍNH',
                    val: recommendationContext.score_contributions.G,
                    max: 25,
                  },
                  {
                    key: 'T',
                    label: 'QUỸ THỜI GIAN',
                    val: recommendationContext.score_contributions.T,
                    max: 15,
                  },
                  {
                    key: 'P',
                    label: 'KHẨU VỊ QUEN',
                    val: recommendationContext.score_contributions.P,
                    max: 10,
                  },
                ].map((crit, idx) => (
                  <div
                    key={crit.key}
                    className={`py-1.5 sm:py-0 ${
                      idx === 0
                        ? 'sm:pr-3'
                        : idx === 3
                          ? 'sm:pl-3'
                          : 'sm:px-3'
                    }`}
                  >
                    <strong className="block font-serif text-[20px] font-bold text-[#181512]">
                      {formatScoreValue(crit.val)}
                      <span className="font-sans text-[12px] font-normal text-[#6B5E52]">
                        /{crit.max}
                      </span>
                    </strong>
                    <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#595047]">
                      {crit.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DINH DƯỠNG ĐỊNH LƯỢNG TẦNG 2 THEO USDA — CHỈ HIỂN THỊ KHI usda_nutrition != null (ADR-004, DEF-09) */}
          {usdaNutrition && (
            <section
              aria-label="Ước tính dinh dưỡng định lượng theo USDA"
              data-testid="usda-nutrition-section"
              className={`space-y-3 border-t border-[#CDB9A2]/80 pt-4 transition-opacity ${
                isScalingServings ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-[20px] font-bold text-[#181512]">
                  Ước tính dinh dưỡng theo USDA
                </h2>
                <span className="text-[12.5px] font-medium tabular-nums text-[#595047]">
                  Tổng cho {currentServings} khẩu phần
                </span>
              </div>

              <div className="grid grid-cols-2 border-y border-[#BDA992]/80 py-2.5 tabular-nums sm:grid-cols-4 sm:divide-x sm:divide-[#BDA992]/80">
                <div className="py-1.5 sm:py-0 sm:pr-3">
                  <strong
                    data-testid="usda-kcal-value"
                    className="block font-serif text-[24px] font-bold text-[#B4490E]"
                  >
                    {formatNutrientNumber(usdaNutrition.kcal)}
                  </strong>
                  <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#595047]">
                    KCAL NĂNG LƯỢNG
                  </span>
                </div>

                <div className="py-1.5 sm:px-3 sm:py-0">
                  <strong
                    data-testid="usda-protein-value"
                    className="block font-serif text-[24px] font-bold text-[#181512]"
                  >
                    {formatNutrientNumber(usdaNutrition.protein_g)}g
                  </strong>
                  <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#595047]">
                    CHẤT ĐẠM
                  </span>
                </div>

                <div className="py-1.5 sm:px-3 sm:py-0">
                  <strong
                    data-testid="usda-fat-value"
                    className="block font-serif text-[24px] font-bold text-[#181512]"
                  >
                    {formatNutrientNumber(usdaNutrition.fat_g)}g
                  </strong>
                  <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#595047]">
                    CHẤT BÉO
                  </span>
                </div>

                <div className="py-1.5 sm:py-0 sm:pl-3">
                  <strong
                    data-testid="usda-carb-value"
                    className="block font-serif text-[24px] font-bold text-[#181512]"
                  >
                    {formatNutrientNumber(usdaNutrition.carb_g)}g
                  </strong>
                  <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#595047]">
                    TINH BỘT
                  </span>
                </div>
              </div>

              {usdaNutrition.scaling_warning_vi && (
                <p
                  data-testid="usda-scaling-warning"
                  className="text-[12.5px] italic leading-relaxed text-[#8F3708]"
                >
                  {usdaNutrition.scaling_warning_vi}
                </p>
              )}

              {usdaNutrition.raw_portion_note_vi && (
                <p
                  data-testid="usda-raw-portion-note"
                  className="text-[12px] leading-relaxed text-[#595047]"
                >
                  {usdaNutrition.raw_portion_note_vi}
                </p>
              )}

              {usdaNutrition.excluded_optional_notes_vi &&
                usdaNutrition.excluded_optional_notes_vi.length > 0 && (
                  <ul className="list-disc pl-4 text-[12px] text-[#6B5E52]">
                    {usdaNutrition.excluded_optional_notes_vi.map((note, idx) => (
                      <li key={`opt-note-${idx}`}>{note}</li>
                    ))}
                  </ul>
                )}

              {usdaNutrition.source_urls.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11.5px] font-semibold text-[#595047]">
                    Dữ liệu chuẩn 100g:
                  </span>
                  {usdaNutrition.source_urls
                    .filter((url) => isSafeHttpUrl(url))
                    .slice(0, 3)
                    .map((url, idx) => (
                      <a
                        key={`usda-src-${idx}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#FFF8F0]/80 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#B4490E] transition hover:bg-[#FFF8F0] hover:underline"
                      >
                        <span>USDA #{idx + 1}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                </div>
              )}
            </section>
          )}

          {/* NHÃN DINH DƯỠNG THAM KHẢO TẦNG 1 */}
          <section
            aria-label="Nhãn dinh dưỡng tham khảo và miễn trừ trách nhiệm"
            data-testid="nutrition-evidence-section"
            className="space-y-4 pt-1"
          >
            <h2 className="font-serif text-[20px] font-bold text-[#181512]">
              Nhãn dinh dưỡng tham khảo
            </h2>

            {recipe.nutrition_evidence.length > 0 ? (
              <div className="space-y-4">
                {recipe.nutrition_evidence.map((ev) => (
                  <div
                    key={ev.tag.id}
                    data-testid={`nutrition-tag-${ev.tag.code}`}
                    className="flex flex-col items-start gap-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center rounded-full border border-[#B89F86] bg-[#EFE2D2] px-2 text-center">
                      <span className="text-[11px] font-bold leading-tight text-[#181512]">
                        {ev.tag.name_vi}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      {ev.tag.description && (
                        <p className="text-[13.5px] leading-relaxed text-[#3B3027]">
                          {ev.tag.description}
                        </p>
                      )}

                      {ev.note && (
                        <p className="text-[12px] italic text-[#595047]">
                          {ev.note}
                        </p>
                      )}

                      {ev.source_urls.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="text-[11.5px] font-semibold text-[#595047]">
                            Nguồn dẫn chứng:
                          </span>
                          {ev.source_urls
                            .filter((url) => isSafeHttpUrl(url))
                            .map((url, idx) => (
                              <a
                                key={`${ev.tag.id}-src-${idx}`}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#FFF8F0]/80 px-3 py-1 text-[11.5px] font-semibold text-[#B4490E] transition hover:bg-[#FFF8F0] hover:underline"
                              >
                                <span>Tham khảo #{idx + 1}</span>
                                <ExternalLink
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              </a>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p
                data-testid="nutrition-empty-note"
                className="text-[13.5px] italic text-[#595047]"
              >
                Công thức này hiện chưa có nhãn dinh dưỡng định tính được kiểm
                duyệt.
              </p>
            )}

            <p
              data-testid="nutrition-disclaimer"
              className="border-t border-[#CDB9A2]/80 pt-3 text-[12.5px] leading-relaxed text-[#4A4037]"
            >
              {MANDATORY_NUTRITION_DISCLAIMER}
            </p>
          </section>
        </div>

        {/* Cột phải: Đĩa món ăn tròn lớn */}
        <div className="lg:col-span-5">
          <div className="relative mx-auto w-full max-w-[380px]">
            <BotanicalDecor
              variant="rosemary"
              className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 text-[#8B7660]/40"
            />
            <BotanicalDecor
              variant="basil"
              className="pointer-events-none absolute -bottom-6 -left-6 h-28 w-28 text-[#8B7660]/35"
            />

            <div className="relative z-10 aspect-square w-full overflow-hidden rounded-full bg-[#181512] ring-[6px] ring-[#FFF8F0] shadow-[0_24px_52px_rgba(24,21,18,0.18)]">
              {!imageError ? (
                <img
                  src={resolveRecipeCoverUrl(
                    recipe.slug,
                    recipe.cover_image_url
                  )}
                  alt={recipe.name_vi}
                  onError={() => setImageError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#2A2421] font-serif text-sm font-bold text-[#EFE2D2]">
                  FoodVision AI
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* KHỐI NGUYÊN LIỆU & GIA VỊ */}
      <div className="grid grid-cols-1 items-start gap-8 border-t border-[#CDB9A2] pt-8 lg:grid-cols-12">
        <section
          aria-label="Nguyên liệu chính và phụ"
          data-testid="recipe-main-ingredients"
          className="lg:col-span-7"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-[21px] font-bold text-[#181512]">
              Nguyên liệu ({mainIngredients.length})
            </h2>
            <span className="text-[12.5px] font-medium tabular-nums text-[#595047]">
              Định lượng cho {currentServings} người
            </span>
          </div>

          {mainIngredients.length === 0 ? (
            <p className="py-3 text-sm text-[#595047]">
              Chưa cập nhật danh sách nguyên liệu.
            </p>
          ) : (
            <ul className="divide-y divide-[#D5C3AE]/80">
              {mainIngredients.map((item) => {
                const isMatched = matchedIdSet.has(item.ingredient_id);
                const isMissing = missingIdSet.has(item.ingredient_id);

                return (
                  <li
                    key={`${item.ingredient_id}-${item.sort_order}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-semibold text-[#181512]">
                        {item.name_vi}
                      </span>

                      <span className="rounded-full bg-[#EFE2D2] px-2.5 py-0.5 text-[11px] font-medium text-[#595047]">
                        {item.is_required ? 'Bắt buộc' : 'Tùy chọn'}
                      </span>

                      {isMatched && (
                        <span className="rounded-full bg-[#FFF8F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#181512]">
                          Đã có trong bếp
                        </span>
                      )}

                      {isMissing && (
                        <span className="rounded-full bg-[#F4DEC9] px-2.5 py-0.5 text-[11px] font-semibold text-[#B4490E]">
                          Cần mua thêm
                        </span>
                      )}
                    </div>

                    <span
                      data-testid={`ingredient-qty-${item.ingredient_id}`}
                      className="text-[14px] font-medium text-[#3F362E] tabular-nums"
                    >
                      {renderIngredientQuantity(
                        item,
                        baseServings,
                        currentServings
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-label="Gia vị cần chuẩn bị"
          data-testid="recipe-pantry-ingredients"
          className="lg:col-span-5"
        >
          <h2 className="mb-4 font-serif text-[21px] font-bold text-[#181512]">
            Gia vị cần chuẩn bị ({pantryIngredients.length})
          </h2>

          {pantryIngredients.length === 0 ? (
            <p className="py-3 text-sm text-[#595047]">
              Không yêu cầu gia vị cơ bản.
            </p>
          ) : (
            <ul className="divide-y divide-[#D5C3AE]/80">
              {pantryIngredients.map((item) => {
                const isMissing = missingIdSet.has(item.ingredient_id);
                return (
                  <li
                    key={`${item.ingredient_id}-${item.sort_order}`}
                    className="py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[15px] font-semibold text-[#181512]">
                          {item.name_vi}
                        </span>
                        {isMissing && (
                          <span className="rounded-full bg-[#F4DEC9] px-2.5 py-0.5 text-[11px] font-semibold text-[#B4490E]">
                            Đang hết
                          </span>
                        )}
                      </div>

                      <span
                        data-testid={`ingredient-qty-${item.ingredient_id}`}
                        className="text-[14px] font-medium text-[#3F362E] tabular-nums"
                      >
                        {renderIngredientQuantity(
                          item,
                          baseServings,
                          currentServings
                        )}
                      </span>
                    </div>
                    {item.scaling_hint_vi && (
                      <p
                        data-testid={`spice-scaling-hint-${item.ingredient_id}`}
                        className="mt-1 text-[11.5px] italic text-[#8F3708]"
                      >
                        {item.scaling_hint_vi}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* KHỐI CÁC BƯỚC CHẾ BIẾN */}
      <section
        aria-label="Các bước chế biến"
        className="border-t border-[#CDB9A2] pt-8"
      >
        <h2 className="font-serif text-[21px] font-bold text-[#181512]">
          Các bước chế biến ({sortedSteps.length} bước)
        </h2>

        <ol
          data-testid="recipe-steps-list"
          className="mt-4 divide-y divide-[#D5C3AE]/75"
        >
          {sortedSteps.map((step) => (
            <li
              key={step.step_no}
              className="flex items-start gap-3.5 py-4 first:pt-1 last:pb-1"
            >
              <span className="w-6 shrink-0 font-serif text-[19px] font-bold text-[#B4490E] tabular-nums">
                {step.step_no}.
              </span>

              <div className="flex-1 space-y-1">
                <p className="max-w-[72ch] text-[15px] leading-relaxed text-[#181512]">
                  {step.instruction}
                </p>

                {step.estimated_minutes !== null && (
                  <p className="text-[12px] font-medium text-[#595047] tabular-nums">
                    Ước tính {step.estimated_minutes} phút
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ĐÁNH GIÁ CÔNG THỨC (PHẢN HỒI HỌC MÁY LR 18 CHIỀU — TP 08, FR-11) */}
      <section
        aria-label="Đánh giá công thức"
        data-testid="recipe-feedback-section"
        className="rounded-[20px] bg-[#FFF8F0] p-6 shadow-[0_8px_24px_rgba(24,21,18,0.05)]"
      >
        <h2 className="font-serif text-[20px] font-bold text-[#181512]">
          Đánh giá món ăn này
        </h2>
        <p className="mt-1 text-[13px] text-[#595047]">
          Phản hồi 4–5 sao (thích) hoặc 1–2 sao (chưa hợp) sẽ giúp mô hình Hồi
          quy Logistic 18 chiều học khẩu vị riêng cho những lần gợi ý tiếp theo.
        </p>

        <form onSubmit={handleSubmitFeedback} className="mt-4 space-y-3">
          <div
            role="radiogroup"
            aria-label="Chọn số sao từ 1 đến 5"
            className="flex flex-wrap items-center gap-2"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                data-testid={`feedback-star-${star}`}
                aria-label={`${star} sao`}
                onClick={() => setRatingValue(star)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition ${
                  ratingValue >= star
                    ? 'bg-[#B4490E] text-white'
                    : 'border border-[#D9C7B2] bg-white text-[#595047] hover:border-[#B4490E]'
                }`}
              >
                <Star
                  className={`h-3.5 w-3.5 ${ratingValue >= star ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{star}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              maxLength={500}
              value={feedbackNote}
              onChange={(e) => setFeedbackNote(e.target.value)}
              placeholder="Ghi chú ngắn sau khi nấu (tùy chọn)..."
              className="flex-1 rounded-full border border-[#D9C7B2] bg-white px-4 py-2 text-[13px] text-[#181512] focus:border-[#B4490E] focus:outline-none"
            />
            <button
              type="submit"
              data-testid="submit-feedback-btn"
              disabled={isSubmittingFeedback || ratingValue < 1}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#181512] px-5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#B4490E] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {user
                  ? isSubmittingFeedback
                    ? 'Đang gửi...'
                    : 'Gửi đánh giá'
                  : 'Đăng nhập để đánh giá'}
              </span>
            </button>
          </div>

          {feedbackStatus && (
            <p
              data-testid="feedback-status-msg"
              className="text-[12.5px] font-medium text-[#1F5623]"
            >
              {feedbackStatus}
            </p>
          )}
        </form>
      </section>

      {/* THẺ CÔNG THỨC & NGUỒN THAM KHẢO */}
      <section
        aria-label="Thẻ công thức và nguồn tham khảo"
        className="space-y-5 border-t border-[#CDB9A2] pt-8"
      >
        <div className="flex flex-wrap gap-2">
          {recipeTags.map((tagLabel) => (
            <span
              key={tagLabel}
              className="rounded-full bg-[#EFE2D2] px-3.5 py-1 text-xs font-medium text-[#3B3027]"
            >
              {tagLabel}
            </span>
          ))}
        </div>

        {(recipe.source_name || recipe.source_url || recipe.content_license) && (
          <div
            data-testid="recipe-source-footer"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5C3AE] pt-4 text-xs text-[#4A4037]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#181512]">
                Nguồn công thức:
              </span>
              <span>{recipe.source_name ?? 'Biên soạn nội bộ FoodVision'}</span>
              {isSafeHttpUrl(recipe.source_url) && (
                <a
                  href={recipe.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1 px-1.5 font-semibold text-[#B4490E] hover:underline"
                >
                  <span>Liên kết gốc</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>

            {recipe.content_license && (
              <span className="rounded-full bg-[#EFE2D2] px-3 py-1 font-medium text-[#3B3027]">
                Giấy phép: {recipe.content_license}
              </span>
            )}
          </div>
        )}
      </section>
    </article>
  );
};
