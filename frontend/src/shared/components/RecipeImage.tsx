import { useState } from 'react';
import { resolveRecipeCoverUrl } from '../utils/recipeCover';
import { RECIPE_PHOTOS } from '../utils/recipePhotoCredits';

export interface RecipeImageProps {
  slug: string;
  name: string;
  url?: string | null;
  className?: string;
  compact?: boolean;
  priority?: boolean;
  lowPriority?: boolean;
  showCredit?: boolean;
  showPlaceholderLabel?: boolean;
  creditPlacement?: 'bar' | 'bottom-left';
}

export function RecipeImage({
  slug,
  name,
  url,
  className = '',
  compact = false,
  priority = false,
  lowPriority = false,
  showCredit = true,
  showPlaceholderLabel,
  creditPlacement = 'bar',
}: RecipeImageProps) {
  const source = resolveRecipeCoverUrl(slug, url);
  const credit = RECIPE_PHOTOS[slug];
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (source && source !== failedSource) {
    const showOverlayCredit = showCredit && credit?.src === source;
    const fullCreditTitle = credit
      ? `Ảnh: ${credit.author} · ${credit.license} · Cắt khung hiển thị`
      : undefined;

    return (
      <span className="relative block h-full w-full">
        <img
          src={source}
          alt={name}
          loading={priority ? 'eager' : 'lazy'}
          {...{
            fetchpriority: priority ? 'high' : lowPriority ? 'low' : undefined,
          }}
          decoding="async"
          onError={() => setFailedSource(source)}
          className={`h-full w-full object-cover ${className}`}
        />
        {showOverlayCredit &&
          (creditPlacement === 'bottom-left' ? (
            <span
              title={fullCreditTitle}
              data-testid="recipe-image-credit"
              className="pointer-events-none absolute bottom-2.5 left-2.5 right-[4rem] w-fit max-w-[calc(100%-4.625rem)] truncate rounded-[6px] bg-ink/80 px-2 py-1 text-[12px] leading-tight text-white/95 backdrop-blur-[2px]"
            >
              Ảnh: {credit.author} · {credit.license}
            </span>
          ) : (
            <span
              title={fullCreditTitle}
              data-testid="recipe-image-credit"
              className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-ink/80 px-2.5 py-1 text-[12px] leading-tight text-white/95 backdrop-blur-[2px]"
            >
              Ảnh: {credit.author} · {credit.license}
            </span>
          ))}
      </span>
    );
  }

  return (
    <div
      className={`fv-recipe-placeholder select-none ${className}`}
      role="img"
      aria-label={`${name}: chưa cập nhật ảnh món`}
    >
      <svg
        viewBox="0 0 120 84"
        width={compact ? 56 : 76}
        height={compact ? 40 : 54}
        fill="none"
        aria-hidden="true"
        className="text-border-strong"
      >
        <ellipse
          cx="60"
          cy="52"
          rx="42"
          ry="21"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <ellipse
          cx="60"
          cy="52"
          rx="28"
          ry="13"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M48 31c-5-6 4-8 0-14m12 14c-5-6 4-8 0-14m12 14c-5-6 4-8 0-14"
          stroke="var(--fv-primary)"
          strokeWidth="1.35"
          strokeLinecap="round"
          opacity="0.65"
        />
      </svg>
      {(showPlaceholderLabel ?? !compact) && (
        <span className="text-[12px] font-medium text-muted">
          Chưa cập nhật ảnh món
        </span>
      )}
    </div>
  );
}
