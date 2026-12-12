import React, { useEffect, useRef, useState } from 'react';
import { getIngredientNameById } from '../../../shared/api/mockData';
import {
  CuisineCode,
  Ingredient,
  RecommendationItem,
} from '../../../shared/api/types';
import { formatScoreValue } from '../../../shared/utils/formatters';
import { resolveRecipeCoverUrl } from '../../../shared/utils/recipeCover';

export interface RecommendationCardProps {
  item: RecommendationItem;
  knownIngredients: Ingredient[];
  onSelectRecipe: (recipeId: string, item: RecommendationItem) => void;
}

const CUISINE_LABELS: Record<CuisineCode, string> = {
  VN: 'Món Việt',
  EU: 'Món Âu',
  US: 'Món Mỹ',
};

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  item,
  knownIngredients,
  onSelectRecipe,
}) => {
  const [imageError, setImageError] = useState(false);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const popoverWrapperRef = useRef<HTMLDivElement | null>(null);

  const { recipe } = item;
  const resolvedCoverUrl = resolveRecipeCoverUrl(
    recipe.slug,
    recipe.cover_image_url
  );
  const isReady = item.availability === 'ready';

  const missingNames = item.missing_required_ingredient_ids.map((id) =>
    getIngredientNameById(id, knownIngredients)
  );
  const firstMissing = missingNames[0] ?? '';
  const extraMissingCount = Math.max(0, missingNames.length - 1);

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
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showScoreBreakdown]);

  return (
    <article
      data-testid={`recommendation-card-${recipe.slug}`}
      className="group relative flex flex-col items-center pt-16"
    >
      {/* Đĩa món ăn tròn lớn 144px đồng bộ 100% với Trang chủ chuẩn Phương án A */}
      <div className="relative z-10 -mb-16 h-36 w-36 shrink-0 overflow-hidden rounded-full bg-[#181512] ring-4 ring-[#FFF8F0] shadow-[0_12px_26px_rgba(24,21,18,0.16)] transition duration-300 group-hover:scale-[1.03]">
        {resolvedCoverUrl && !imageError ? (
          <img
            src={resolvedCoverUrl}
            alt={recipe.name_vi}
            loading="lazy"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#2A2421] font-serif text-xs font-bold text-[#EFE2D2]">
            FoodVision
          </div>
        )}
      </div>

      {/* Thân thẻ trắng kem #FFF8F0 sạch thoáng nguyên bản Phương án A */}
      <div className="relative flex w-full flex-1 flex-col justify-between rounded-tl-[26px] rounded-br-[26px] rounded-tr-[6px] rounded-bl-[6px] bg-[#FFF8F0] px-5 pb-5 pt-20 text-left shadow-[0_10px_28px_rgba(24,21,18,0.06)] transition duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_16px_36px_rgba(24,21,18,0.1)]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              data-testid={`availability-badge-${recipe.slug}`}
              className={`inline-flex max-w-[62%] items-center truncate rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                isReady
                  ? 'bg-[#EADBC8] font-semibold text-[#181512]'
                  : 'bg-[#EFE2D2] text-[#4A4037]'
              }`}
            >
              {isReady ? (
                <span>Nấu được ngay</span>
              ) : item.reasoning_status === 'MISSING_CONFIRMED' ? (
                <span className="truncate">
                  Đã báo hết: {firstMissing}
                  {extraMissingCount > 0 ? ` +${extraMissingCount}` : ''}
                </span>
              ) : (
                <span className="truncate">
                  Chưa thấy: {firstMissing}
                  {extraMissingCount > 0 ? ` +${extraMissingCount}` : ''}
                </span>
              )}
            </span>

            {/* Bấm nhẹ vào huy hiệu điểm để mở chi tiết cách tính điểm XAI mà không làm rối mặt thẻ */}
            <div ref={popoverWrapperRef} className="relative z-20 shrink-0">
              <button
                type="button"
                data-testid={`recommendation-score-${recipe.slug}`}
                aria-expanded={showScoreBreakdown}
                title="Bấm để xem chi tiết điểm phù hợp"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowScoreBreakdown((prev) => !prev);
                }}
                className="rounded-full bg-[#EFE2D2] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#181512] tabular-nums transition hover:bg-[#E3D1BC]"
              >
                {formatScoreValue(item.score)} điểm
              </button>

              <div
                data-testid={`score-xai-${recipe.slug}`}
                className={
                  showScoreBreakdown
                    ? 'absolute right-0 top-full z-30 mt-2 w-64 rounded-[14px] bg-[#FFFDF9] p-3.5 text-[12px] text-[#181512] shadow-[0_16px_38px_rgba(24,21,18,0.18)]'
                    : 'sr-only'
                }
              >
                <p className="font-serif text-[14px] font-bold text-[#181512]">
                  Chi tiết điểm phù hợp (XAI)
                </p>
                <dl className="mt-2 divide-y divide-[#EADFD2] tabular-nums">
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-[#595047]">Nguyên liệu sẵn có (C)</dt>
                    <dd className="font-semibold text-[#181512]">
                      {formatScoreValue(item.score_contributions.C)}/50
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-[#595047]">Nguyên liệu chính (G)</dt>
                    <dd className="font-semibold text-[#181512]">
                      {formatScoreValue(item.score_contributions.G)}/25
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-[#595047]">Quỹ thời gian (T)</dt>
                    <dd className="font-semibold text-[#181512]">
                      {formatScoreValue(item.score_contributions.T)}/15
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-[#595047]">Khẩu vị quen (P)</dt>
                    <dd className="font-semibold text-[#181512]">
                      {formatScoreValue(item.score_contributions.P)}/10
                    </dd>
                  </div>
                  {item.personalization_breakdown && (
                    <div
                      data-testid={`score-xai-lr-${recipe.slug}`}
                      className="flex items-center justify-between py-1.5 text-[#B4490E]"
                    >
                      <dt>
                        Học máy LR (λ=
                        {Math.round(
                          item.personalization_breakdown.lambda_pers * 100
                        )}
                        %)
                      </dt>
                      <dd className="font-bold">
                        {item.personalization_breakdown.lr_delta >= 0
                          ? '+'
                          : ''}
                        {formatScoreValue(
                          item.personalization_breakdown.lr_delta
                        )}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 font-bold text-[#181512]">
                    <dt>Tổng điểm cuối</dt>
                    <dd>{formatScoreValue(item.score)}/100</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <h3 className="mt-3 line-clamp-2 min-h-[3.2rem] font-serif text-[19px] font-bold leading-snug text-[#181512] transition group-hover:text-[#B4490E]">
            {recipe.name_vi}
          </h3>

          <p className="mt-1 text-[12.5px] font-medium text-[#595047] tabular-nums">
            {CUISINE_LABELS[recipe.cuisine_code]} · {recipe.total_minutes} phút
          </p>

          <p className="mt-2 line-clamp-2 min-h-[2.65rem] text-[13px] leading-relaxed text-[#4A4037]">
            {item.explanation_vi}
          </p>

          {item.substitution_notes && item.substitution_notes.length > 0 && (
            <p
              data-testid={`substitution-note-${recipe.slug}`}
              className="mt-1.5 rounded-[10px] bg-[#EFE2D2]/60 px-2.5 py-1 text-[11.5px] font-medium text-[#59402B]"
            >
              {item.substitution_notes[0]}
            </p>
          )}

          {missingNames.length > 0 && (
            <div
              data-testid={`missing-ingredients-${recipe.slug}`}
              className="sr-only"
            >
              {missingNames.map((name) => (
                <span key={name}>Thiếu: {name} </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 pt-1">
          <button
            type="button"
            data-testid={`view-recipe-detail-${recipe.slug}`}
            onClick={() => onSelectRecipe(recipe.id, item)}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#B4490E] transition after:absolute after:inset-0 after:content-[''] group-hover:text-[#181512] focus:outline-none"
          >
            <span>Xem công thức</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </article>
  );
};
