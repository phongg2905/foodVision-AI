import React from 'react';
import { Leaf } from 'lucide-react';
import type { Ingredient } from '../../../shared/api/types';
import {
  getIngredientSpriteStyle,
  getWickerBasketSpriteStyle,
} from '../utils/ingredientSprites';

export interface IngredientPictureProps {
  ingredient?: Pick<Ingredient, 'slug' | 'name_vi'>;
  variant?: 'ingredient' | 'basket';
  omitClipInset?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Renders an ingredient illustration from the approved sprite sheets (items.png / extra.png)
 * or the arched-handle wicker basket. Falls back cleanly to a botanical initial badge for
 * newly added CMS ingredients not yet in the sprite atlas.
 */
export const IngredientPicture: React.FC<IngredientPictureProps> = ({
  ingredient,
  variant = 'ingredient',
  omitClipInset = false,
  className = '',
  style,
}) => {
  if (variant === 'basket') {
    const basketStyle = getWickerBasketSpriteStyle();
    return (
      <span
        aria-hidden="true"
        className={`fv-ing-pic ${className}`}
        style={{ ...basketStyle, ...style }}
      />
    );
  }

  const spriteStyle = ingredient
    ? getIngredientSpriteStyle(ingredient.slug, { omitClipInset })
    : null;

  if (spriteStyle) {
    return (
      <span
        aria-hidden="true"
        className={`fv-ing-pic ${className}`}
        style={{ ...spriteStyle, ...style }}
      />
    );
  }

  const initial = (ingredient?.name_vi || '?').trim().charAt(0).toUpperCase();

  return (
    <span
      aria-hidden="true"
      className={`inline-grid aspect-square place-items-center rounded-full bg-olive-soft font-semibold text-olive ${className}`}
      style={style}
    >
      {initial ? (
        <span className="text-[13px] leading-none">{initial}</span>
      ) : (
        <Leaf className="h-4 w-4" />
      )}
    </span>
  );
};
