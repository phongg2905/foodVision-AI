/** Keep actual supplied recipe images; legacy stock placeholders are not dish evidence. */
import { RECIPE_PHOTOS } from './recipePhotoCredits';
export function resolveRecipeCoverUrl(slug: string, coverImageUrl: string | null | undefined): string {
  const url = coverImageUrl?.trim() ?? '';
  if (!url || /(^|\/)images\.unsplash\.com\//i.test(url)) return RECIPE_PHOTOS[slug]?.src ?? '';
  return /^(https?:\/\/|\/(?!\/))/.test(url) ? url : '';
}
