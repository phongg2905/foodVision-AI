import React from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import {
  RecipeDetail,
  RecommendationItem,
} from '../../../shared/api/types';
import { formatScoreValue } from '../../../shared/utils/formatters';
import {
  formatNutrientNumber,
  isSafeHttpUrl,
  MANDATORY_NUTRITION_DISCLAIMER,
} from './recipeDetailUtils';

export interface RecipeNutritionSectionProps {
  recipe: RecipeDetail;
  recommendationContext?: RecommendationItem;
  currentServings: number;
  isScalingServings: boolean;
  isNutritionOpen?: boolean;
  onNutritionOpenChange?: (open: boolean) => void;
}

export const RecipeNutritionSection: React.FC<RecipeNutritionSectionProps> = ({
  recipe,
  recommendationContext,
  currentServings,
  isScalingServings,
  isNutritionOpen,
  onNutritionOpenChange,
}) => {
  const usdaNutrition = recipe.usda_nutrition ?? null;
  const nutritionSummaryPreview = [
    usdaNutrition ? `~${formatNutrientNumber(usdaNutrition.kcal)} kcal` : null,
    recipe.nutrition_evidence.length > 0
      ? `${recipe.nutrition_evidence.length} nhãn tham khảo`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      {recommendationContext && (
        <details
          data-testid="detail-recommendation-summary"
          className="group rounded-panel border border-border-soft bg-warm/55 p-3.5 text-[13.5px] text-ink sm:p-4"
        >
          <summary className="flex min-h-[44px] cursor-pointer list-none flex-wrap items-center justify-between gap-2">
            <span className="font-serif text-[18px] font-bold text-ink">
              Vì sao món này được gợi ý?{' '}
              <span className="text-primary tabular-nums">
                {Math.round(recommendationContext.score)}/100
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-chip border px-2.5 py-0.5 text-[12px] font-semibold ${
                  recommendationContext.availability === 'ready'
                    ? 'border-olive-border bg-olive-soft text-olive-deep'
                    : 'border-warning-border bg-warning-soft text-warning'
                }`}
              >
                {recommendationContext.availability === 'ready'
                  ? 'Đủ loại nguyên liệu bắt buộc'
                  : `Cần bổ sung ${recommendationContext.missing_required_ingredient_ids.length} nguyên liệu`}
              </span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </span>
          </summary>

          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            {recommendationContext.explanation_vi}
          </p>

          <div
            data-testid="detail-xai-breakdown-grid"
            className="mt-3 grid grid-cols-2 gap-2 border-t border-border-soft pt-3 tabular-nums sm:grid-cols-4 sm:divide-x sm:divide-border-soft"
          >
            {[
              {
                key: 'C',
                label: 'Nguyên liệu bắt buộc',
                val: recommendationContext.score_contributions.C,
                max: 50,
              },
              {
                key: 'G',
                label: 'Nguyên liệu chính',
                val: recommendationContext.score_contributions.G,
                max: 25,
              },
              {
                key: 'T',
                label: 'Thời gian ưu tiên',
                val: recommendationContext.score_contributions.T,
                max: 15,
              },
              {
                key: 'P',
                label: 'Khẩu vị yêu thích',
                val: recommendationContext.score_contributions.P,
                max: 10,
              },
            ].map((crit, idx) => (
              <div
                key={crit.key}
                className={idx === 0 ? 'sm:pr-2' : 'sm:px-2'}
              >
                <strong className="block font-serif text-[19px] font-bold text-ink">
                  {formatScoreValue(crit.val)}
                  <span className="font-sans text-[12px] font-normal text-muted">
                    /{crit.max}
                  </span>
                </strong>
                <span className="text-[12px] font-semibold text-muted">
                  {crit.label}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-2.5 text-[12px] text-muted">
            Điểm tổng hợp từ 4 tiêu chí xếp hạng (không phải tỷ lệ % nguyên liệu
            đang có). Định lượng đang hiển thị cho {currentServings} người.
          </p>
        </details>
      )}

      <details
        id="recipe-nutrition"
        open={isNutritionOpen}
        onToggle={(event) =>
          onNutritionOpenChange?.(event.currentTarget.open)
        }
        className="group rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="font-serif text-[21px] font-bold text-ink">
              Dinh dưỡng &amp; nguồn tham khảo
            </span>
            {nutritionSummaryPreview && (
              <span className="text-[13px] font-medium text-muted tabular-nums">
                {nutritionSummaryPreview}
              </span>
            )}
          </div>
          <ChevronDown
            className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-5 space-y-6 border-t border-border pt-5">
          {usdaNutrition && (
            <section
              aria-label="Ước tính dinh dưỡng định lượng theo USDA"
              data-testid="usda-nutrition-section"
              className={`space-y-3 transition-opacity ${
                isScalingServings ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-[20px] font-bold text-ink">
                  Ước tính dinh dưỡng theo USDA
                </h2>
                <span className="text-[13px] font-medium tabular-nums text-muted">
                  Tổng cho {currentServings} khẩu phần
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-control bg-canvas/85 p-4 tabular-nums sm:grid-cols-4 sm:divide-x sm:divide-border">
                <div className="sm:pr-3">
                  <strong
                    data-testid="usda-kcal-value"
                    className="block font-serif text-[24px] font-bold text-primary"
                  >
                    {formatNutrientNumber(usdaNutrition.kcal)}
                  </strong>
                  <span className="text-[12px] font-semibold text-muted">
                    Kcal năng lượng
                  </span>
                </div>

                <div className="sm:px-3">
                  <strong
                    data-testid="usda-protein-value"
                    className="block font-serif text-[24px] font-bold text-ink"
                  >
                    {formatNutrientNumber(usdaNutrition.protein_g)}g
                  </strong>
                  <span className="text-[12px] font-semibold text-muted">
                    Chất đạm
                  </span>
                </div>

                <div className="sm:px-3">
                  <strong
                    data-testid="usda-fat-value"
                    className="block font-serif text-[24px] font-bold text-ink"
                  >
                    {formatNutrientNumber(usdaNutrition.fat_g)}g
                  </strong>
                  <span className="text-[12px] font-semibold text-muted">
                    Chất béo
                  </span>
                </div>

                <div className="sm:pl-3">
                  <strong
                    data-testid="usda-carb-value"
                    className="block font-serif text-[24px] font-bold text-ink"
                  >
                    {formatNutrientNumber(usdaNutrition.carb_g)}g
                  </strong>
                  <span className="text-[12px] font-semibold text-muted">
                    Tinh bột
                  </span>
                </div>
              </div>

              {usdaNutrition.scaling_warning_vi && (
                <p
                  data-testid="usda-scaling-warning"
                  className="text-[13px] italic leading-relaxed text-warning"
                >
                  {usdaNutrition.scaling_warning_vi}
                </p>
              )}

              {usdaNutrition.raw_portion_note_vi && (
                <p data-testid="usda-raw-portion-note" className="text-sm text-muted">{usdaNutrition.raw_portion_note_vi}</p>
              )}
              {!!usdaNutrition.excluded_optional_notes_vi?.length && (
                <ul className="list-disc pl-4 text-sm text-muted">
                  {usdaNutrition.excluded_optional_notes_vi.map((note) => <li key={note}>{note}</li>)}
                </ul>
              )}
              {usdaNutrition.source_urls.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[12px] font-semibold text-muted">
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
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-border bg-canvas px-3 py-1 text-[12px] font-semibold text-primary transition hover:border-primary hover:underline sm:min-h-[34px]"
                      >
                        <span>USDA #{idx + 1}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                </div>
              )}
            </section>
          )}

          <section
            aria-label="Nhãn dinh dưỡng tham khảo và miễn trừ trách nhiệm"
            data-testid="nutrition-evidence-section"
            className="space-y-4"
          >
            <h2 className="font-serif text-[20px] font-bold text-ink">
              Nhãn dinh dưỡng tham khảo
            </h2>

            {recipe.nutrition_evidence.length > 0 ? (
              <div className="divide-y divide-border border-y border-border">
                {recipe.nutrition_evidence.map((ev) => (
                  <div
                    key={ev.tag.id}
                    data-testid={`nutrition-tag-${ev.tag.code}`}
                    className="flex flex-col items-start gap-2.5 py-3.5 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <span className="inline-flex shrink-0 rounded-chip border border-olive-border bg-olive-soft px-3 py-1.5 text-[12.5px] font-bold text-olive-strong">
                      {ev.tag.name_vi}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      {ev.tag.description && (
                        <p className="text-[14px] leading-relaxed text-ink">
                          {ev.tag.description}
                        </p>
                      )}

                      {ev.note && (
                        <p className="text-[12.5px] italic text-muted">
                          {ev.note}
                        </p>
                      )}

                      {ev.source_urls.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="text-[12px] font-semibold text-muted">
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
                                className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-border bg-canvas px-3 py-1 text-[12px] font-semibold text-primary transition hover:border-primary hover:underline sm:min-h-[34px]"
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
                className="text-[14px] italic text-muted"
              >
                Công thức này hiện chưa có nhãn dinh dưỡng định tính được kiểm
                duyệt.
              </p>
            )}

            <p
              data-testid="nutrition-disclaimer"
              className="border-t border-border pt-3 text-[13px] leading-relaxed text-muted"
            >
              {MANDATORY_NUTRITION_DISCLAIMER}
            </p>
          </section>
        </div>
      </details>
    </>
  );
};
