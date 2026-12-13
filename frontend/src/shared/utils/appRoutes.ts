import { CuisineCode, MaxDurationFilter } from '../api/types';

export type PersonalSpace = 'favorites' | 'history' | 'preferences';

export type RoutableSpace =
  | 'home'
  | 'recipes'
  | 'kitchen'
  | PersonalSpace
  | 'admin';

export type DetailReturnSpace =
  | 'home'
  | 'recipes'
  | 'kitchen'
  | 'favorites'
  | 'history'
  | 'preferences';

export interface CatalogUrlFilters {
  query?: string;
  cuisine?: CuisineCode | null;
  maxMinutes?: MaxDurationFilter;
  page?: number;
}

export interface ParsedCatalogFilters {
  query: string;
  cuisine: CuisineCode | null;
  maxMinutes: MaxDurationFilter;
  page: number;
}

const VALID_CUISINES = new Set<CuisineCode>(['VN', 'EU', 'US']);
const VALID_MAX_MINUTES = new Set<number>([15, 30, 60]);

export function normalizeSpaceTab(rawTab: string | null): RoutableSpace {
  if (rawTab === 'kitchen' || rawTab === 'recommendations') {
    return 'kitchen';
  }
  if (rawTab === 'recipes') {
    return 'recipes';
  }
  if (rawTab === 'favorites') {
    return 'favorites';
  }
  if (rawTab === 'history') {
    return 'history';
  }
  if (rawTab === 'preferences' || rawTab === 'account' || rawTab === 'profile') {
    return 'preferences';
  }
  if (rawTab === 'admin') {
    return 'admin';
  }
  return 'home';
}

export function buildSpaceUrl(space: string): string {
  const normalized = normalizeSpaceTab(space);
  if (normalized === 'admin') return '/admin';
  if (normalized === 'home') return '/';
  const params = new URLSearchParams();
  params.set('tab', normalized);
  return `/?${params.toString()}`;
}

export function buildRecipeDetailUrl(
  recipeId: string,
  returnTab: DetailReturnSpace = 'recipes'
): string {
  const params = new URLSearchParams();
  params.set('tab', returnTab);
  params.set('recipe', recipeId);
  return `/?${params.toString()}`;
}

export function buildCatalogUrl(filters?: CatalogUrlFilters): string {
  const params = new URLSearchParams();
  params.set('tab', 'recipes');
  const trimmedQuery = filters?.query?.trim() ?? '';
  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }
  if (filters?.cuisine && VALID_CUISINES.has(filters.cuisine)) {
    params.set('cuisine', filters.cuisine);
  }
  if (
    typeof filters?.maxMinutes === 'number' &&
    VALID_MAX_MINUTES.has(filters.maxMinutes)
  ) {
    params.set('max', String(filters.maxMinutes));
  }
  if (
    typeof filters?.page === 'number' &&
    Number.isInteger(filters.page) &&
    filters.page > 1
  ) {
    params.set('page', String(filters.page));
  }
  return `/?${params.toString()}`;
}

export function parseCatalogFiltersFromSearch(
  search: string
): ParsedCatalogFilters {
  const params = new URLSearchParams(search);
  const rawQuery = (params.get('q') ?? '').trim();
  const rawCuisine = params.get('cuisine');
  const cuisine: CuisineCode | null =
    rawCuisine && VALID_CUISINES.has(rawCuisine as CuisineCode)
      ? (rawCuisine as CuisineCode)
      : null;

  const rawMax = params.get('max');
  const parsedMax = rawMax ? Number(rawMax) : NaN;
  const maxMinutes: MaxDurationFilter = VALID_MAX_MINUTES.has(parsedMax)
    ? (parsedMax as MaxDurationFilter)
    : null;

  const rawPage = params.get('page');
  const parsedPage = rawPage ? Number.parseInt(rawPage, 10) : 1;
  const page =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return {
    query: rawQuery,
    cuisine,
    maxMinutes,
    page,
  };
}

export function isPlainLeftClick(
  event: React.MouseEvent<HTMLAnchorElement>
): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
