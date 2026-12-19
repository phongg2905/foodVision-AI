import type { Ingredient } from '../../../shared/api/types';
import { getIngredientSpriteStyle } from './ingredientSprites';

const MAX_FLYING_ITEMS = 4;
const FLY_DURATION_MS = 480;
const FLY_STAGGER_MS = 75;
const DOCK_BOUNCE_MS = 240;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
}

export interface FlyAnimationController {
  fly: (
    items: readonly Ingredient[],
    sourceRect: DOMRect | null,
    dockElement: HTMLElement | null
  ) => void;
  cancelAll: () => void;
}

/**
 * Controller managing curved-arc flying thumbnails into the floating basket dock
 * with full unmount/navigation cleanup and prefers-reduced-motion compliance.
 */
export function createFlyToBasketController(): FlyAnimationController {
  const activeNodes = new Set<HTMLElement>();
  const activeAnimations = new Set<Animation>();

  const cancelAll = () => {
    activeAnimations.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animation cancel errors
      }
    });
    activeAnimations.clear();
    activeNodes.forEach((node) => node.remove());
    activeNodes.clear();
  };

  const fly = (
    items: readonly Ingredient[],
    sourceRect: DOMRect | null,
    dockElement: HTMLElement | null
  ) => {
    if (
      items.length === 0 ||
      !dockElement ||
      typeof document === 'undefined' ||
      prefersReducedMotion() ||
      typeof HTMLElement === 'undefined' ||
      typeof HTMLElement.prototype.animate !== 'function'
    ) {
      return;
    }

    const dest = dockElement.getBoundingClientRect();
    if (dest.width === 0 && dest.height === 0) return;

    const startX = sourceRect
      ? sourceRect.left + sourceRect.width / 2 - 28
      : window.innerWidth / 2 - 28;
    const startY = sourceRect
      ? sourceRect.top + sourceRect.height / 2 - 28
      : window.innerHeight / 2 - 28;

    items.slice(0, MAX_FLYING_ITEMS).forEach((item, index) => {
      const spriteStyle = getIngredientSpriteStyle(item.slug);
      const flyer = document.createElement('div');
      flyer.setAttribute('aria-hidden', 'true');
      flyer.style.position = 'fixed';
      flyer.style.top = '0';
      flyer.style.left = '0';
      flyer.style.width = '56px';
      flyer.style.height = '56px';
      flyer.style.borderRadius = '9999px';
      flyer.style.backgroundColor = '#ffffff';
      flyer.style.boxShadow = '0 6px 18px rgba(48, 38, 30, 0.2)';
      flyer.style.display = 'grid';
      flyer.style.placeItems = 'center';
      flyer.style.pointerEvents = 'none';
      flyer.style.zIndex = '65';
      flyer.style.opacity = '0';

      const inner = document.createElement('span');
      inner.style.width = '44px';
      inner.style.height = '44px';
      inner.style.display = 'inline-block';
      inner.style.backgroundRepeat = 'no-repeat';

      if (spriteStyle) {
        if (spriteStyle.backgroundImage) {
          inner.style.backgroundImage = String(spriteStyle.backgroundImage);
        }
        if (spriteStyle.backgroundSize) {
          inner.style.backgroundSize = String(spriteStyle.backgroundSize);
        }
        if (spriteStyle.backgroundPosition) {
          inner.style.backgroundPosition = String(spriteStyle.backgroundPosition);
        }
        if (spriteStyle.clipPath) {
          inner.style.clipPath = String(spriteStyle.clipPath);
        }
      } else {
        inner.textContent = item.name_vi.trim().charAt(0).toUpperCase();
        inner.style.display = 'grid';
        inner.style.placeItems = 'center';
        inner.style.fontWeight = '700';
        inner.style.color = '#55663b';
      }

      flyer.appendChild(inner);
      document.body.appendChild(flyer);
      activeNodes.add(flyer);

      const endX = dest.left + 25 + index * 10;
      const endY = dest.top + Math.max(4, dest.height / 2 - 24);
      const midX = (startX + endX) / 2 + 56;
      const midY = Math.min(startY, dest.top) - 56;

      const anim = flyer.animate(
        [
          {
            transform: `translate(${startX}px, ${startY}px) scale(1)`,
            opacity: 1,
          },
          {
            transform: `translate(${midX}px, ${midY}px) scale(0.92)`,
            opacity: 1,
            offset: 0.36,
          },
          {
            transform: `translate(${endX}px, ${endY}px) scale(0.4)`,
            opacity: 0.9,
          },
        ],
        {
          duration: FLY_DURATION_MS,
          delay: index * FLY_STAGGER_MS,
          easing: 'ease-in',
        }
      );

      activeAnimations.add(anim);

      const finishCleanup = () => {
        activeAnimations.delete(anim);
        activeNodes.delete(flyer);
        flyer.remove();
      };

      anim.onfinish = () => {
        finishCleanup();
        if (dockElement.isConnected && !prefersReducedMotion()) {
          try {
            const bounce = dockElement.animate(
              [
                { transform: 'translateX(-50%) scale(1)' },
                { transform: 'translateX(-50%) scale(1.035)' },
                { transform: 'translateX(-50%) scale(1)' },
              ],
              { duration: DOCK_BOUNCE_MS, easing: 'ease-out' }
            );
            activeAnimations.add(bounce);
            bounce.onfinish = () => activeAnimations.delete(bounce);
            bounce.oncancel = () => activeAnimations.delete(bounce);
          } catch {
            // Ignore bounce failures
          }
        }
      };

      anim.oncancel = finishCleanup;
    });
  };

  return { fly, cancelAll };
}
