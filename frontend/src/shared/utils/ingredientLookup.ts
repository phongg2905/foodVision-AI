import { Ingredient } from '../api/types';

/**
 * Resolve display name for an ingredient UUID from the already-loaded catalog
 * without pulling static mock datasets into runtime UI chunks.
 */
export function resolveIngredientNameById(
  ingredientId: string,
  knownIngredients?: Ingredient[]
): string {
  if (knownIngredients && knownIngredients.length > 0) {
    const found = knownIngredients.find((item) => item.id === ingredientId);
    if (found) return found.name_vi;
  }
  return `Nguyên liệu (${ingredientId.slice(0, 6)})`;
}
