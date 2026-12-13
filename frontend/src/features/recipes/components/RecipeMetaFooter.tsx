import React from 'react';
import { ExternalLink } from 'lucide-react';
import { RecipeDetail } from '../../../shared/api/types';
import { resolveRecipeCoverUrl } from '../../../shared/utils/recipeCover';
import { RECIPE_PHOTOS } from '../../../shared/utils/recipePhotoCredits';
import { isSafeHttpUrl } from './recipeDetailUtils';

export interface RecipeMetaFooterProps {
  recipe: RecipeDetail;
  recipeTags: string[];
}

export const RecipeMetaFooter: React.FC<RecipeMetaFooterProps> = ({
  recipe,
  recipeTags,
}) => {
  const matchedPhoto =
    RECIPE_PHOTOS[recipe.slug]?.src ===
    resolveRecipeCoverUrl(recipe.slug, recipe.cover_image_url)
      ? RECIPE_PHOTOS[recipe.slug]
      : null;

  return (
    <>
      {matchedPhoto && (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-relaxed text-muted">
          <span>Ảnh minh họa món:</span>
          <a
            className="inline-flex min-h-[44px] items-center underline sm:min-h-[28px]"
            href={matchedPhoto.source}
            target="_blank"
            rel="noopener noreferrer"
          >
            {matchedPhoto.author} / Nguồn ảnh
          </a>
          <span aria-hidden="true">·</span>
          <a
            className="inline-flex min-h-[44px] items-center underline sm:min-h-[28px]"
            href={matchedPhoto.licenseUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {matchedPhoto.license}
          </a>
          <span>· Cắt khung để hiển thị; thành phẩm thực tế có thể khác.</span>
          {matchedPhoto.original && (
            <a
              className="inline-flex min-h-[44px] items-center underline sm:min-h-[28px]"
              href={matchedPhoto.original}
              target="_blank"
              rel="noopener noreferrer"
            >
              Bài gốc HungryHuy
            </a>
          )}
        </p>
      )}

      <section
        aria-label="Thẻ công thức và nguồn tham khảo"
        className="space-y-4 border-t border-border pt-5"
      >
        <div className="flex flex-wrap gap-2">
          {recipeTags.map((tagLabel) => (
            <span
              key={tagLabel}
              className="rounded-chip border border-border-soft bg-warm px-3 py-1 text-[12.5px] font-medium text-ink"
            >
              {tagLabel}
            </span>
          ))}
        </div>

        {(recipe.source_name || recipe.source_url || recipe.content_license) && (
          <div
            data-testid="recipe-source-footer"
            className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">Nguồn công thức:</span>
              <span>
                {recipe.source_name ?? 'Biên soạn nội bộ FoodVision'}
              </span>
              {isSafeHttpUrl(recipe.source_url) && (
                <a
                  href={recipe.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-primary hover:underline sm:min-h-[34px]"
                >
                  <span>Liên kết gốc</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            {recipe.content_license && (
              <span className="rounded-chip border border-border bg-surface px-3 py-1 text-[12px] font-semibold text-ink">
                Giấy phép: {recipe.content_license}
              </span>
            )}
          </div>
        )}
      </section>
    </>
  );
};
