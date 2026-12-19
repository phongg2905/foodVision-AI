import type { CSSProperties } from 'react';
import type { Ingredient } from '../../../shared/api/types';

export const ITEMS_SPRITE_URL = '/kitchen/items.png';
export const EXTRA_SPRITE_URL = '/kitchen/extra.png';

/** Cell 15 in the 4x4 items.png grid is the arched-handle wicker basket. */
export const WICKER_BASKET_CELL_INDEX = 15;

/**
 * Exact 1-to-1 slug mapping into items.png (4x4 grid, 0..14; cell 15 = basket).
 * Derived from verified canonical backend slugs, never relying on array index IDs.
 */
const ITEMS_SPRITE_BY_SLUG: Record<string, number> = {
  'ca-chua': 0,
  'trung-ga': 1,
  'ca-rot': 2,
  'bong-cai-xanh': 3,
  'thit-bo': 4,
  'khoai-tay': 5,
  'hanh-tay': 6,
  toi: 7,
  'thit-ga-song': 9,
  tom: 10,
  'thit-ba-chi': 11,
  'hanh-la': 12,
  nam: 13,
  'dau-hu': 14,
};

/**
 * Exact 1-to-1 slug mapping into extra.png (6x6 irregular grid, cell indices 0..33).
 */
const EXTRA_SPRITE_BY_SLUG: Record<string, number> = {
  ot: 0,
  'dua-leo': 1,
  'bap-cai': 2,
  'thit-heo-song': 3,
  'ca-nguyen-con': 4,
  gung: 5,
  'ot-chuong': 6,
  'bap-ngot': 7,
  'mi-y': 8,
  'bo-lat': 9,
  'pho-mai-cheddar': 10,
  'banh-mi-burger': 11,
  'xa-lach': 12,
  sa: 13,
  nghe: 14,
  'la-chanh': 15,
  'hanh-tim': 16,
  chanh: 17,
  'rau-muong': 18,
  'cai-thia': 19,
  'bi-do': 20,
  'muc-tuoi': 21,
  'cua-dong': 22,
  'rau-day': 23,
  'mong-toi': 24,
  'bun-tuoi': 25,
  'me-chua': 26,
  'suon-heo': 27,
  'dau-que': 28,
  'bi-dao': 29,
  'ca-tim': 30,
  'gia-do': 31,
  'muop-huong': 32,
  'dau-phong': 33,
};

/** Legacy/regional slug aliases that resolve to an existing sprite cleanly. */
const SLUG_SPRITE_ALIASES: Record<string, string> = {
  'tom-tuoi': 'tom',
  'uc-ga': 'thit-ga-song',
  'thit-heo': 'thit-ba-chi',
  bap: 'bap-ngot',
};

/** Irregular 6x6 cut boundaries normalized to 600x600 coordinate space for extra.png. */
const EXTRA_X_CUTS: readonly (readonly number[])[] = [
  [0, 104, 204, 298, 396, 503, 600],
  [0, 102, 201, 297, 405, 501, 600],
  [0, 104, 201, 296, 400, 500, 600],
  [0, 101, 199, 290, 394, 500, 600],
  [0, 101, 198, 294, 394, 500, 600],
  [0, 100, 198, 297, 395, 500, 600],
];
const EXTRA_Y_CUTS: readonly number[] = [0, 107, 218, 314, 411, 505, 600];

/**
 * Preferred gallery display order (first 6 items fill the desktop top row when present in catalog).
 * Never truncates or restricts catalog length; any newly added backend items follow naturally.
 */
export const PREFERRED_INGREDIENT_SLUGS: readonly string[] = [
  'ca-chua',
  'trung-ga',
  'dau-hu',
  'thit-ba-chi',
  'ca-rot',
  'bong-cai-xanh',
  'thit-bo',
  'tom',
  'hanh-la',
  'hanh-tay',
  'toi',
  'khoai-tay',
  'ot',
  'thit-ga-song',
  'xa-lach',
  'nam',
  'dua-leo',
  'ot-chuong',
];

const PREFERRED_ORDER_INDEX = new Map<string, number>(
  PREFERRED_INGREDIENT_SLUGS.map((slug, idx) => [slug, idx] as const)
);

export function sortCatalogIngredientsForGallery(
  ingredients: readonly Ingredient[]
): Ingredient[] {
  return [...ingredients].sort((a, b) => {
    const rankA = PREFERRED_ORDER_INDEX.get(a.slug);
    const rankB = PREFERRED_ORDER_INDEX.get(b.slug);
    if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
    if (rankA !== undefined) return -1;
    if (rankB !== undefined) return 1;
    return a.name_vi.localeCompare(b.name_vi, 'vi');
  });
}

export function getItemsCellStyle(cellIndex: number): CSSProperties {
  const col = cellIndex % 4;
  const row = Math.floor(cellIndex / 4);
  return {
    backgroundImage: `url(${ITEMS_SPRITE_URL})`,
    backgroundSize: '400% 400%',
    backgroundPosition: `${(col * 100) / 3}% ${(row * 100) / 3}%`,
  };
}

export function getExtraCellStyle(
  cellIndex: number,
  options?: { omitClipInset?: boolean }
): CSSProperties {
  const row = Math.floor(cellIndex / 6);
  const col = cellIndex % 6;
  const xs = EXTRA_X_CUTS[row];
  const width = xs[col + 1] - xs[col];
  const height = EXTRA_Y_CUTS[row + 1] - EXTRA_Y_CUTS[row];
  const side = Math.max(width, height) + 2;
  const x = xs[col] - (side - width) / 2;
  const y = EXTRA_Y_CUTS[row] - (side - height) / 2;
  const bgSize = `${60000 / side}% ${60000 / side}%`;
  const bgPos = `${(x * 100) / (600 - side)}% ${(y * 100) / (600 - side)}%`;

  const style: CSSProperties = {
    backgroundImage: `url(${EXTRA_SPRITE_URL})`,
    backgroundSize: bgSize,
    backgroundPosition: bgPos,
  };

  if (!options?.omitClipInset) {
    const vInset = ((side - height) * 50) / side;
    const hInset = ((side - width) * 50) / side;
    style.clipPath = `inset(${vInset}% ${hInset}%)`;
  }

  return style;
}

export function getIngredientSpriteStyle(
  slug: string,
  options?: { omitClipInset?: boolean }
): CSSProperties | null {
  const canonicalSlug = SLUG_SPRITE_ALIASES[slug] ?? slug;
  const itemsIdx = ITEMS_SPRITE_BY_SLUG[canonicalSlug];
  if (itemsIdx !== undefined) {
    return getItemsCellStyle(itemsIdx);
  }
  const extraIdx = EXTRA_SPRITE_BY_SLUG[canonicalSlug];
  if (extraIdx !== undefined) {
    return getExtraCellStyle(extraIdx, options);
  }
  return null;
}

export function getWickerBasketSpriteStyle(): CSSProperties {
  return getItemsCellStyle(WICKER_BASKET_CELL_INDEX);
}
