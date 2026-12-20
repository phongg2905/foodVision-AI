import React from 'react';
import type { Ingredient } from '../../../shared/api/types';
import { IngredientPicture } from './IngredientPicture';

export interface VirtualBasketProps {
  selectedIngredients: readonly Ingredient[];
  className?: string;
}

/**
 * Three-layer interactive wicker basket:
 *   1. Back basket image (arched handle + interior)
 *   2. Up to 3 most-recently added ingredients nested inside with gentle rotation
 *   3. Clipped front basket rim hiding the bottom edges of the food items
 * Empty basket intentionally contains zero placeholder ingredients.
 */
export const VirtualBasket: React.FC<VirtualBasketProps> = ({
  selectedIngredients,
  className = '',
}) => {
  const recentItems = selectedIngredients.slice(-3);

  return (
    <span
      data-testid="virtual-basket"
      data-item-count={selectedIngredients.length}
      className={`fv-virtual-basket block ${className}`}
    >
      <IngredientPicture
        variant="basket"
        className="fv-virtual-basket-base"
      />

      {recentItems.map((item, idx) => {
        const leftPx = recentItems.length === 1 ? 26 : 12 + idx * 16;
        const rotateDeg = idx * 15 - 12;
        return (
          <IngredientPicture
            key={item.id}
            ingredient={item}
            omitClipInset
            className="fv-virtual-basket-food"
            style={{
              left: `${leftPx}px`,
              transform: `rotate(${rotateDeg}deg)`,
            }}
          />
        );
      })}

      <IngredientPicture
        variant="basket"
        className="fv-virtual-basket-base fv-virtual-basket-front"
      />
    </span>
  );
};
