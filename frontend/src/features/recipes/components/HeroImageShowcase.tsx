import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { BotanicalDecor } from '../../../shared/components/BotanicalDecor';
import { RecipeImage } from '../../../shared/components/RecipeImage';

export type HeroShowcaseSlot = 'left' | 'center' | 'right';

export interface HeroShowcaseItem {
  id: string;
  src: string;
  alt: string;
  slug: string;
}

export const HERO_HOLD_MS = 4500;
export const HERO_TRANSITION_MS = 800;

export const HERO_SHOWCASE_ITEMS: readonly HeroShowcaseItem[] = [
  {
    id: 'tomato-egg-soup',
    src: '/recipes/canh-ca-chua-trung.jpg',
    slug: 'canh-ca-chua-trung',
    alt: 'Canh cà chua trứng thanh nhẹ',
  },
  {
    id: 'vietnamese-feast',
    src: '/recipes/dau-hu-sot-ca-chua.jpg',
    slug: 'dau-hu-sot-ca-chua',
    alt: 'Đậu hũ sốt cà chua',
  },
  {
    id: 'fresh-salad',
    src: '/recipes/bo-xao-ot-chuong-hanh-tay.jpg',
    slug: 'bo-xao-ot-chuong-hanh-tay',
    alt: 'Bò xào ớt chuông hành tây',
  },
];

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getInitialDocumentHidden(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  return document.visibilityState === 'hidden' || Boolean(document.hidden);
}

function resolveSlot(itemIndex: number, centerIndex: number): HeroShowcaseSlot {
  const total = HERO_SHOWCASE_ITEMS.length;
  if (itemIndex === centerIndex) {
    return 'center';
  }
  if (itemIndex === (centerIndex + total - 1) % total) {
    return 'left';
  }
  return 'right';
}

export const HeroImageShowcase: React.FC = () => {
  const [centerIndex, setCenterIndex] = useState<number>(1);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocusWithin, setIsFocusWithin] = useState<boolean>(false);
  const [isUserPaused, setIsUserPaused] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    getInitialReducedMotion
  );
  const [isDocumentHidden, setIsDocumentHidden] = useState<boolean>(
    getInitialDocumentHidden
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleMotionChange);
      return () => {
        mediaQuery.removeEventListener('change', handleMotionChange);
      };
    }

    mediaQuery.addListener(handleMotionChange);
    return () => {
      mediaQuery.removeListener(handleMotionChange);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const handleVisibilityChange = () => {
      setIsDocumentHidden(
        document.visibilityState === 'hidden' || Boolean(document.hidden)
      );
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const shouldAutoPlay =
    !prefersReducedMotion &&
    !isUserPaused &&
    !isHovered &&
    !isFocusWithin &&
    !isDocumentHidden;

  useEffect(() => {
    if (!isTransitioning) {
      return;
    }
    if (prefersReducedMotion) {
      setIsTransitioning(false);
      return;
    }

    const transitionTimer = window.setTimeout(() => {
      setIsTransitioning(false);
    }, HERO_TRANSITION_MS);

    return () => {
      window.clearTimeout(transitionTimer);
    };
  }, [isTransitioning, prefersReducedMotion]);

  useEffect(() => {
    if (!shouldAutoPlay || isTransitioning) {
      return;
    }

    const holdTimer = window.setTimeout(() => {
      setCenterIndex((prev) => (prev + 1) % HERO_SHOWCASE_ITEMS.length);
      setIsTransitioning(true);
    }, HERO_HOLD_MS);

    return () => {
      window.clearTimeout(holdTimer);
    };
  }, [shouldAutoPlay, isTransitioning]);

  const handleFocusCapture = () => {
    setIsFocusWithin(true);
  };

  const handleBlurCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && event.currentTarget.contains(nextTarget)) {
      return;
    }
    setIsFocusWithin(false);
  };

  return (
    <div
      data-testid="hero-image-showcase"
      data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
      data-paused={(!shouldAutoPlay).toString()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      className="fv-hero-showcase relative mx-auto w-full max-w-[740px] lg:col-span-7"
    >
      <BotanicalDecor
        variant="rosemary"
        className="pointer-events-none absolute -right-4 -top-6 h-24 w-24 text-border-strong/30 sm:-right-6"
      />
      <BotanicalDecor
        variant="basil"
        className="pointer-events-none absolute -bottom-6 right-2 h-24 w-24 text-border-strong/25"
      />

      <div
        data-testid="hero-image-stage"
        className="fv-hero-stage relative z-10 w-full select-none"
      >
        {HERO_SHOWCASE_ITEMS.map((item, index) => {
          const slot = resolveSlot(index, centerIndex);
          const isWrapping =
            !prefersReducedMotion && isTransitioning && slot === 'right';

          return (
            <div
              key={item.id}
              data-testid={`hero-showcase-card-${item.id}`}
              data-slot={slot}
              data-wrapping={isWrapping ? 'true' : 'false'}
              className="fv-hero-card overflow-hidden bg-ink"
            >
              <RecipeImage
                slug={item.slug}
                url={item.src}
                name={item.alt}
                priority={index === 1}
                lowPriority={index !== 1}
                showCredit={false}
                className="fv-hero-card-img h-full w-full object-cover"
              />
            </div>
          );
        })}
      </div>

      {/* Điều khiển dừng/chạy ảnh theo WCAG 2.2.2 & DESIGN.md */}
      <div className="relative z-20 mt-3 flex items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Chọn ảnh món nổi bật"
          className="inline-flex items-center"
        >
          {HERO_SHOWCASE_ITEMS.map((item, index) => {
            const isActive = index === centerIndex;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Xem ảnh ${item.alt}`}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => {
                  setCenterIndex(index);
                  setIsTransitioning(false);
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full transition sm:h-9 sm:w-9"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 rounded-full transition-[width,background-color] duration-200 ${
                    isActive
                      ? 'w-6 bg-primary'
                      : 'w-2 bg-border-strong/70 hover:bg-ink/60'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {!prefersReducedMotion && (
          <button
            type="button"
            data-testid="hero-rotation-toggle-btn"
            aria-pressed={isUserPaused}
            aria-label={
              isUserPaused
                ? 'Tiếp tục chuyển ảnh món ăn'
                : 'Tạm dừng chuyển ảnh món ăn'
            }
            onClick={() => setIsUserPaused((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-strong bg-surface/95 px-3.5 text-[12.5px] font-semibold text-ink shadow-sm transition hover:border-primary hover:text-primary sm:min-h-[36px] sm:px-3"
          >
            {isUserPaused ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tiếp tục</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tạm dừng</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
