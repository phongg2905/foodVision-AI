import type { Ingredient, RecommendationItem } from '../../shared/api/types';

// Only summarize the current server-filtered page. Never infer recipe eligibility.
export function findBasketAddition(
  items: RecommendationItem[],
  catalog: Ingredient[],
  excluded: ReadonlySet<string>
) {
  const recipes = new Map<string, Set<string>>();
  for (const item of items) {
    if (item.availability !== 'missing' || item.reasoning_status !== 'UNKNOWN') continue;
    const missing = new Set(item.missing_required_ingredient_ids);
    if (missing.size !== 1) continue;
    const [id] = missing;
    if (excluded.has(id)) continue;
    const ids = recipes.get(id) ?? new Set<string>();
    ids.add(item.recipe.id);
    recipes.set(id, ids);
  }
  const byId = new Map(catalog.map(item => [item.id, item]));
  let best: { ingredient: Ingredient; count: number } | undefined;
  for (const [id, ids] of recipes) {
    const ingredient = byId.get(id);
    if (!ingredient?.is_active || ingredient.category === 'pantry') continue;
    if (!best || ids.size > best.count) best = { ingredient, count: ids.size };
  }
  return best;
}

export function byBasketUsage(items: RecommendationItem[], selected: ReadonlySet<string>) {
  // Stable ties preserve the API's ranking, including personalization.
  return items.map(item => ({
    item,
    count: new Set(item.matched_ingredient_ids.filter(id => selected.has(id))).size,
  })).sort((a, b) => b.count - a.count).map(entry => entry.item);
}
