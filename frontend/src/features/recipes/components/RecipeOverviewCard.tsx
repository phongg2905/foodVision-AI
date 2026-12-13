import React from 'react';
import { ChevronDown, Minus, Play, Plus } from 'lucide-react';
import { PORTION_SCALING_WARNING_VI } from '../../../shared/api/recipesApi';
import { RecipeDetail } from '../../../shared/api/types';
import { RecipeImage } from '../../../shared/components/RecipeImage';
import { Button } from '../../../shared/ui';
import { CUISINE_LABELS } from '../../../shared/utils/cuisineLabels';
import { SERVINGS_OPTIONS } from './recipeDetailUtils';

export interface RecipeOverviewCardProps {
  recipe: RecipeDetail;
  hasSteps: boolean;
  baseServings: number;
  currentServings: number;
  isPortionScaled: boolean;
  isScalingServings: boolean;
  hasUsdaNutrition: boolean;
  cookingTriggerRef: React.RefObject<HTMLButtonElement>;
  onOpenCookingMode: () => void;
  onJumpToNutrition?: () => void;
  onChangeServings: (servings: number) => void;
  onResetServings: () => void;
}

export const RecipeOverviewCard: React.FC<RecipeOverviewCardProps> = ({
  recipe,
  hasSteps,
  baseServings,
  currentServings,
  isPortionScaled,
  isScalingServings,
  hasUsdaNutrition,
  cookingTriggerRef,
  onOpenCookingMode,
  onJumpToNutrition,
  onChangeServings,
  onResetServings,
}) => (
  <section
    aria-label="Tổng quan món ăn"
    className="rounded-[20px] border border-border bg-surface p-4 shadow-card sm:p-6"
  >
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8">
      {/* Hình ảnh món ăn xuất hiện ngay đầu trên mobile, cột phải trên desktop */}
      <div className="order-1 lg:order-2 lg:col-span-5">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-panel bg-warm sm:aspect-[4/3]">
          <RecipeImage
            priority
            showCredit={false}
            slug={recipe.slug}
            name={recipe.name_vi}
            url={recipe.cover_image_url}
          />
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <span className="rounded-chip border border-border/90 bg-surface/95 px-2.5 py-1 text-[12px] font-semibold text-ink shadow-sm">
              {CUISINE_LABELS[recipe.cuisine_code]}
            </span>
            <span className="rounded-chip border border-border/90 bg-surface/95 px-2.5 py-1 text-[12px] font-bold text-primary tabular-nums shadow-sm">
              {recipe.total_minutes} phút
            </span>
          </div>
        </div>
      </div>

      <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
        <div>
          <h1 className="font-serif text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">
            {recipe.name_vi}
          </h1>

          {recipe.description && (
            <p className="mt-2 max-w-[62ch] text-[14.5px] leading-relaxed text-muted sm:text-[15.5px]">
              {recipe.description}
            </p>
          )}
        </div>

        {/* Một CTA chính + thanh liên kết neo gọn 1 dòng */}
        <div className="flex flex-wrap items-center gap-2.5">
          {hasSteps && (
            <Button
              ref={cookingTriggerRef}
              variant="primary"
              size="md"
              data-testid="open-cooking-mode-btn"
              leftIcon={<Play className="h-4 w-4 fill-current" aria-hidden="true" />}
              onClick={onOpenCookingMode}
              className="min-h-[46px]"
            >
              Bắt đầu nấu từng bước
            </Button>
          )}

          <nav
            aria-label="Đi nhanh trong công thức"
            className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold"
          >
            <a
              href="#recipe-ingredients"
              className="inline-flex min-h-[44px] items-center rounded-chip border border-border-strong bg-canvas px-3 text-ink transition hover:border-primary hover:text-primary sm:min-h-[38px]"
            >
              Nguyên liệu
            </a>
            <a
              href="#recipe-instructions"
              className="inline-flex min-h-[44px] items-center rounded-chip border border-border-strong bg-canvas px-3 text-ink transition hover:border-primary hover:text-primary sm:min-h-[38px]"
            >
              Các bước
            </a>
            <a
              href="#recipe-nutrition"
              onClick={() => onJumpToNutrition?.()}
              className="inline-flex min-h-[44px] items-center rounded-chip border border-border-strong bg-canvas px-3 text-ink transition hover:border-primary hover:text-primary sm:min-h-[38px]"
            >
              Dinh dưỡng
            </a>
          </nav>
        </div>

        {/* Chỉ số thời gian & khẩu phần — nền phẳng tách nhóm, không lồng card có viền */}
        <div className="rounded-panel bg-canvas/85 p-3.5 sm:p-4">
          <div
            data-testid="recipe-time-strip"
            className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:divide-x sm:divide-border"
          >
            <div className="hidden pr-3 sm:block">
              <span className="block font-serif text-[24px] font-bold text-ink tabular-nums">
                {recipe.ingredients.length}
              </span>
              <span className="text-[12px] font-semibold text-muted">
                Nguyên liệu
              </span>
            </div>

            <div className="sm:px-3">
              <span className="block font-serif text-[22px] font-bold text-ink tabular-nums sm:text-[24px]">
                {recipe.prep_minutes}
              </span>
              <span className="text-[12px] font-semibold text-muted">
                Phút sơ chế
              </span>
            </div>

            <div className="sm:px-3">
              <span className="block font-serif text-[22px] font-bold text-ink tabular-nums sm:text-[24px]">
                {recipe.cook_minutes}
              </span>
              <span className="text-[12px] font-semibold text-muted">
                Phút nấu
              </span>
            </div>

            <div className="sm:pl-3">
              <span className="block font-serif text-[22px] font-bold text-primary tabular-nums sm:text-[24px]">
                {recipe.total_minutes}
              </span>
              <span className="text-[12px] font-semibold text-primary">
                Tổng phút
              </span>
            </div>
          </div>

          <p
            data-testid="cook-time-br05-note"
            className="mt-2 text-[12px] leading-relaxed text-muted"
          >
            Thời gian nấu đã bao gồm cả thời gian ướp và chờ chế biến (nếu công
            thức có bước ướp).
          </p>

          {/* Bộ chọn khẩu phần tối ưu vùng chạm >= 44px trên mobile */}
          <div
            data-testid="portion-scaling-bar"
            className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3"
          >
            <div>
              <span className="text-[13.5px] font-semibold text-ink">
                Khẩu phần
              </span>
              <span className="ml-1.5 text-[12px] text-muted">
                (gốc {baseServings} người)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center overflow-hidden rounded-full border border-border-strong">
                <button
                  type="button"
                  data-testid="servings-decrease-btn"
                  aria-label="Giảm khẩu phần"
                  disabled={currentServings <= 1 || isScalingServings}
                  onClick={() => onChangeServings(currentServings - 1)}
                  className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-l-full text-ink transition hover:bg-warm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="relative inline-flex items-center border-x border-border">
                  <select
                    aria-label="Chọn số khẩu phần"
                    data-testid="servings-selector"
                    value={currentServings}
                    disabled={isScalingServings}
                    onChange={(e) => onChangeServings(Number(e.target.value))}
                    className="h-[44px] cursor-pointer appearance-none bg-transparent pl-3 pr-7 text-[13.5px] font-semibold tabular-nums text-ink"
                  >
                    {SERVINGS_OPTIONS.map((num) => (
                      <option key={num} value={num}>
                        {num} người
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-muted"
                    aria-hidden="true"
                  />
                </div>

                <button
                  type="button"
                  data-testid="servings-increase-btn"
                  aria-label="Tăng khẩu phần"
                  disabled={currentServings >= 20 || isScalingServings}
                  onClick={() => onChangeServings(currentServings + 1)}
                  className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-r-full text-ink transition hover:bg-warm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {isPortionScaled && (
                <button
                  type="button"
                  data-testid="servings-reset-btn"
                  onClick={onResetServings}
                  className="min-h-[44px] px-1.5 text-[12.5px] font-semibold text-primary hover:underline sm:min-h-[36px]"
                >
                  Về {baseServings} người
                </button>
              )}
            </div>
          </div>

          {!hasUsdaNutrition && isPortionScaled && (
            <p
              data-testid="portion-scaling-warning"
              className="mt-2.5 text-[12.5px] italic leading-relaxed text-warning"
            >
              {PORTION_SCALING_WARNING_VI}
            </p>
          )}
        </div>
      </div>
    </div>
  </section>
);
