import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import { resolveIngredientNameById } from '../../shared/utils/ingredientLookup';
import { postRecommendations } from '../../shared/api/recommendationsApi';
import {
  AllergenCode,
  BlockedSummary,
  CuisineCode,
  Ingredient,
  MaxDurationFilter,
  RecommendationItem,
} from '../../shared/api/types';
import {
  Button,
  EmptyState,
  InlineAlert,
  RecipeCardSkeleton,
} from '../../shared/ui';
import { RecommendationCard } from './components/RecommendationCard';
import { byBasketUsage, findBasketAddition } from './basketSuggestions';
import { RecommendationFilterBar } from './components/RecommendationFilterBar';
import { DesiredTimeSelector } from '../../shared/components/DesiredTimeSelector';
import { RecipeImage } from '../../shared/components/RecipeImage';

interface StarterCombo {
  id: string;
  title: string;
  subtitle: string;
  coverSlug: string;
  slugs: string[];
}

const STUDIO_STARTER_COMBOS: StarterCombo[] = [
  {
    id: 'combo-tofu',
    title: 'Bữa chay thanh đạm',
    subtitle: 'Đậu hũ · Cà chua · Hành lá',
    coverSlug: 'dau-hu-sot-ca-chua',
    slugs: ['dau-hu', 'ca-chua', 'hanh-la'],
  },
  {
    id: 'combo-egg-soup',
    title: 'Canh mây 15 phút',
    subtitle: 'Trứng gà · Cà chua · Hành lá',
    coverSlug: 'canh-ca-chua-trung',
    slugs: ['trung-ga', 'ca-chua', 'hanh-la'],
  },
  {
    id: 'combo-beef',
    title: 'Đổi vị giàu đạm',
    subtitle: 'Thịt bò · Hành tây · Tỏi',
    coverSlug: 'bo-xao-ot-chuong-hanh-tay',
    slugs: ['thit-bo', 'hanh-tay', 'toi'],
  },
];

type StudioAvailabilityTab = 'all' | 'ready' | 'missing';

export interface RecommendationResultsViewProps {
  selectedIngredients: Ingredient[];
  knownCatalogIngredients?: Ingredient[];
  excludedPantryIds: string[];
  allergicIngredientIds?: string[];
  excludedAllergenIds?: AllergenCode[];
  availableEquipment?: string[] | null;
  favoriteIngredientIds?: string[];
  authSyncKey?: string;
  mainIngredientIds: string[];
  onMainIngredientIdsChange: (ids: string[]) => void;
  desiredMinutes: number | null;
  maxCookMinutes?: number | null;
  onDesiredMinutesChange: (minutes: number | null) => void;
  scanId?: string | null;
  onBackToKitchen: () => void;
  onSelectRecipe: (recipeId: string, item: RecommendationItem) => void;
  embeddedInStudio?: boolean;
  searchEnabled?: boolean;
  currentDraftKey?: string;
  onResultsMetaChange?: (meta: {
    draftKey: string;
    totalCount: number;
    readyCount: number;
    isLoading: boolean;
    hasError: boolean;
  }) => void;
  onOpenCookOptions?: () => void;
  onAddIngredient?: (ingredient: Ingredient) => void;
  onApplyStarterSlugs?: (slugs: string[]) => void;
  onOpenCamera?: () => void;
  onOpenPreferences?: () => void;
}

export const RecommendationResultsView: React.FC<
  RecommendationResultsViewProps
> = ({
  selectedIngredients,
  knownCatalogIngredients = [],
  excludedPantryIds,
  allergicIngredientIds,
  excludedAllergenIds,
  availableEquipment,
  favoriteIngredientIds,
  authSyncKey = '',
  mainIngredientIds,
  onMainIngredientIdsChange,
  desiredMinutes,
  maxCookMinutes,
  onDesiredMinutesChange,
  scanId = null,
  onBackToKitchen,
  onSelectRecipe,
  embeddedInStudio = false,
  searchEnabled = true,
  currentDraftKey = '',
  onResultsMetaChange,
  onOpenCookOptions,
  onAddIngredient,
  onApplyStarterSlugs,
  onOpenCamera,
}) => {
  const [cuisineCodes, setCuisineCodes] = useState<CuisineCode[]>([]);
  const [maxTotalMinutes, setMaxTotalMinutes] =
    useState<MaxDurationFilter>(null);
  const [includeMissing, setIncludeMissing] = useState(true);
  const [diversify, setDiversify] = useState(false);
  const [allowSubstitutions, setAllowSubstitutions] = useState(false);
  const [blockedSummary, setBlockedSummary] = useState<BlockedSummary | null>(null);
  const [showStudioFilters, setShowStudioFilters] = useState(false);
  const [showAllMissing, setShowAllMissing] = useState(false);
  const [preferBasket, setPreferBasket] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioAvailabilityTab>('all');

  const [storedItems, setItems] = useState<RecommendationItem[]>([]);
  const [loadedQueryKey, setLoadedQueryKey] = useState<string | null>(null);
  const [loadedSafetyKey, setLoadedSafetyKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const ingredientIdsKey = selectedIngredients.map((item) => item.id).join(',');
  const mainIdsKey = mainIngredientIds.join(',');
  const pantryIdsKey = excludedPantryIds.join(',');
  const allergicIdsKey = (allergicIngredientIds ?? []).join(',');
  const favoriteIdsKey = (favoriteIngredientIds ?? []).join(',');
  const cuisineKey = cuisineCodes.join(',');
  const effectiveMaxMinutes = maxCookMinutes !== undefined ? maxCookMinutes : maxTotalMinutes;
  const safetyKey = JSON.stringify([
    allergicIngredientIds === undefined ? null : allergicIdsKey,
    authSyncKey,
    excludedAllergenIds,
    availableEquipment,
  ]);
  const queryKey = JSON.stringify([ingredientIdsKey, mainIdsKey, pantryIdsKey,
    allergicIngredientIds === undefined ? null : allergicIdsKey,
    favoriteIngredientIds === undefined ? null : favoriteIdsKey,
    authSyncKey, desiredMinutes, cuisineKey, effectiveMaxMinutes, includeMissing, diversify, allowSubstitutions, scanId, embeddedInStudio, safetyKey]);
  // Luôn xóa ngay kết quả cũ khi thay đổi dị ứng/tài khoản hoặc khi lỗi;
  // với thao tác tinh chỉnh thông thường trong cùng ngữ cảnh an toàn thì giữ kết quả cũ làm mờ nhẹ để tránh chớp về (0).
  const canKeepStaleItems =
    storedItems.length > 0 &&
    loadedSafetyKey === safetyKey &&
    !errorMessage;
  const items =
    loadedQueryKey === queryKey
      ? storedItems
      : canKeepStaleItems
        ? storedItems
        : [];
  const showLoading = isLoading || (selectedIngredients.length > 0 && loadedQueryKey !== queryKey && !errorMessage);
  const isSoftRefreshing = showLoading && items.length > 0;


  const latestFiltersRef = useRef({
    selectedIngredients,
    mainIngredientIds,
    excludedPantryIds,
    allergicIngredientIds,
  excludedAllergenIds,
  availableEquipment,
    favoriteIngredientIds,
    cuisineCodes,
    desiredMinutes,
    effectiveMaxMinutes,
    embeddedInStudio,
    includeMissing,
    diversify,
    allowSubstitutions,
    scanId,
    currentDraftKey,
    onResultsMetaChange,
  });
  latestFiltersRef.current = {
    selectedIngredients,
    mainIngredientIds,
    excludedPantryIds,
    allergicIngredientIds,
  excludedAllergenIds,
  availableEquipment,
    favoriteIngredientIds,
    cuisineCodes,
    desiredMinutes,
    effectiveMaxMinutes,
    embeddedInStudio,
    includeMissing,
    diversify,
    allowSubstitutions,
    scanId,
    currentDraftKey,
    onResultsMetaChange,
  };

  useEffect(() => {
    const {
      selectedIngredients: currentSelected,
      mainIngredientIds: currentMainIds,
      excludedPantryIds: currentExcludedPantry,
      allergicIngredientIds: currentAllergicIds,
      excludedAllergenIds: currentAllergenCodes,
      availableEquipment: currentEquipment,
      favoriteIngredientIds: currentFavoriteIds,
      cuisineCodes: currentCuisines,
      desiredMinutes: currentDesiredMinutes,
      effectiveMaxMinutes: currentMaxMinutes,
      embeddedInStudio: currentEmbedded,
      includeMissing: currentIncludeMissing,
      diversify: currentDiversify,
      allowSubstitutions: currentAllowSubstitutions,
      scanId: currentScanId,
    } = latestFiltersRef.current;

    if (!searchEnabled || currentSelected.length === 0) {
      setItems([]);
      setBlockedSummary(null);
      setLoadedQueryKey(null);
      setLoadedSafetyKey(null);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    const desiredHours =
      typeof currentDesiredMinutes === 'number' && currentDesiredMinutes > 0
        ? Math.round((currentDesiredMinutes / 60) * 10000) / 10000
        : 100.0;

    postRecommendations(
      {
        ingredient_ids: currentSelected.map((item) => item.id),
        main_ingredient_ids: currentMainIds,
        desired_hours: desiredHours,
        excluded_pantry_ids: currentExcludedPantry,
        ...(currentAllergicIds !== undefined
          ? { allergic_ingredient_ids: currentAllergicIds }
          : {}),
        ...(currentFavoriteIds !== undefined
          ? { favorite_ingredient_ids: currentFavoriteIds }
          : {}),
        cuisine_codes: currentCuisines,
        max_total_minutes: currentMaxMinutes,
        include_missing: currentEmbedded ? true : currentIncludeMissing,
        diversify: currentDiversify,
        allow_substitutions: currentAllowSubstitutions,
        ...(currentAllergenCodes !== undefined ? { excluded_allergen_ids: currentAllergenCodes } : {}),
        ...(currentEquipment !== undefined ? { available_equipment: currentEquipment } : {}),
        limit: 20,
        ...(currentScanId ? { scan_id: currentScanId } : {}),
      },
      controller.signal
    )
      .then((res) => {
        if (!isCancelled && !controller.signal.aborted) {
          setItems(res.items);
          setBlockedSummary(res.blocked_summary ?? null);
          setLoadedQueryKey(queryKey);
          setLoadedSafetyKey(safetyKey);
          const {
            onResultsMetaChange: notifyMeta,
            currentDraftKey: latestDraftKey,
          } = latestFiltersRef.current;
          if (notifyMeta && latestDraftKey) {
            notifyMeta({
              draftKey: latestDraftKey,
              totalCount: res.items.length,
              readyCount: res.items.filter(
                (item) => item.availability === 'ready'
              ).length,
              isLoading: false,
              hasError: false,
            });
          }
        }
      })
      .catch((err: unknown) => {
        if (
          isCancelled ||
          controller.signal.aborted ||
          (err &&
            typeof err === 'object' &&
            (err as { name?: string }).name === 'AbortError')
        ) {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách gợi ý món ăn.'
        );
      })
      .finally(() => {
        if (!isCancelled && !controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [queryKey, safetyKey, retryTick, searchEnabled]);

  useEffect(() => {
    setShowAllMissing(false);
  }, [ingredientIdsKey, cuisineKey, effectiveMaxMinutes, diversify]);

  const readyItemsCount = items.filter((item) => item.availability === 'ready').length;
  useEffect(() => {
    if (!onResultsMetaChange || !currentDraftKey || !searchEnabled || selectedIngredients.length === 0) {
      return;
    }
    const isFreshForQuery = loadedQueryKey === queryKey;
    onResultsMetaChange({
      draftKey: isFreshForQuery || showLoading ? currentDraftKey : '',
      totalCount: isFreshForQuery ? items.length : 0,
      readyCount: isFreshForQuery ? readyItemsCount : 0,
      isLoading: showLoading,
      hasError: Boolean(errorMessage),
    });
  }, [
    onResultsMetaChange,
    currentDraftKey,
    searchEnabled,
    selectedIngredients.length,
    loadedQueryKey,
    queryKey,
    items.length,
    readyItemsCount,
    showLoading,
    errorMessage,
  ]);

  const substitutionsControl = (
    <label data-testid="toggle-substitutions" className="inline-flex min-h-[44px] items-center gap-2 rounded-control-sm border border-border-strong bg-surface px-2.5 text-sm">
      <input type="checkbox" checked={allowSubstitutions} onChange={(event) => setAllowSubstitutions(event.target.checked)} />
      Gợi ý nguyên liệu thay thế
    </label>
  );
  const blockedNotice = loadedQueryKey === queryKey && !errorMessage && blockedSummary && blockedSummary.total_blocked > 0 && (
    <InlineAlert tone="warning" data-testid="contrastive-blocked-summary">
      Đã lọc {blockedSummary.total_blocked} món
      {blockedSummary.allergen > 0 && ' · Dị ứng: ' + blockedSummary.allergen}
      {blockedSummary.equipment > 0 && ' · Thiếu thiết bị: ' + blockedSummary.equipment}
      {blockedSummary.time > 0 && ' · Vượt thời gian: ' + blockedSummary.time}
      {blockedSummary.cuisine > 0 && ' · Khác ẩm thực: ' + blockedSummary.cuisine}
    </InlineAlert>
  );

  const handleToggleMain = (ingredientId: string) => {
    if (mainIngredientIds.includes(ingredientId)) {
      onMainIngredientIdsChange(
        mainIngredientIds.filter((id) => id !== ingredientId)
      );
    } else {
      onMainIngredientIdsChange([...mainIngredientIds, ingredientId]);
    }
  };

  const handleResetFilters = () => {
    if (maxCookMinutes !== undefined && maxCookMinutes !== null) onDesiredMinutesChange(null);
    setCuisineCodes([]);
    setMaxTotalMinutes(null);
    setIncludeMissing(true);
    setDiversify(false);
    setAllowSubstitutions(false);
    setPreferBasket(false);
    setStudioTab('all');
  };

  const selectedIds = new Set(selectedIngredients.map(item => item.id));
  const ordered = preferBasket ? byBasketUsage(items, selectedIds) : items;
  const readyItems = ordered.filter((item) => item.availability === 'ready');
  const missingItems = ordered.filter((item) => item.availability === 'missing');
  const mainSet = new Set(mainIngredientIds);
  const allKnownIngredients = Array.from(
    new Map(
      [...knownCatalogIngredients, ...selectedIngredients].map(
        (item) => [item.id, item] as const
      )
    ).values()
  );

  if (selectedIngredients.length === 0) {
    return (
      <section
        data-testid="recommend-requires-ingredient"
        aria-label="Quét ảnh và giỏ nguyên liệu mẫu"
        className="space-y-5"
      >
        {embeddedInStudio && onOpenCamera && (
          <div className="flex flex-col justify-between gap-4 rounded-card border border-brand-border bg-primary-soft/60 p-5 sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Camera
                  className="h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-[20px] font-bold leading-snug text-ink">
                  Quét ảnh rổ nguyên liệu
                </h2>
              </div>
              <p className="text-[13.5px] leading-relaxed text-ink/80">
                Chụp hoặc tải ảnh thực phẩm đang bày trên bếp để AI nhận diện
                nhanh.{' '}
                <span className="text-muted">
                  Ảnh chỉ xử lý tạm thời, không lưu ảnh gốc.
                </span>
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              data-testid="empty-state-camera-cta"
              leftIcon={
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              }
              onClick={onOpenCamera}
              className="w-full shrink-0 justify-center sm:w-auto"
            >
              Quét ảnh AI
            </Button>
          </div>
        )}

        {onApplyStarterSlugs ? (
          <div className="space-y-3">
            <h2 className="font-serif text-[20px] font-bold text-ink sm:text-[22px]">
              Hoặc thử nhanh giỏ nguyên liệu mẫu
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              {STUDIO_STARTER_COMBOS.map((combo) => (
                <button
                  key={combo.id}
                  type="button"
                  data-testid={`starter-${combo.id}`}
                  onClick={() => onApplyStarterSlugs(combo.slugs)}
                  className="group flex flex-row items-center overflow-hidden rounded-card border border-border bg-surface text-left shadow-card transition hover:-translate-y-0.5 hover:border-primary hover:shadow-panel sm:flex-col sm:items-stretch"
                >
                  <div className="h-24 w-28 shrink-0 overflow-hidden bg-warm sm:h-auto sm:w-full sm:aspect-[4/3]">
                    <RecipeImage
                      slug={combo.coverSlug}
                      name={combo.title}
                      showCredit={false}
                      showPlaceholderLabel={false}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3.5 py-3 sm:block sm:p-4">
                    <div className="min-w-0">
                      <span className="block font-serif text-[16.5px] font-bold leading-snug text-ink group-hover:text-primary sm:text-[17.5px]">
                        {combo.title}
                      </span>
                      <p className="mt-0.5 truncate text-[12.5px] text-muted sm:mt-1 sm:whitespace-normal sm:text-[13px]">
                        {combo.subtitle}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-[15px] font-semibold text-primary sm:hidden"
                    >
                      →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-card border border-border bg-surface p-6 text-center shadow-card">
            <h2 className="font-serif text-[22px] font-bold text-ink">
              Chọn nguyên liệu để mở thực đơn gợi ý
            </h2>
            <div className="mt-4">
              <Button variant="primary" onClick={onBackToKitchen}>
                Tìm món từ nguyên liệu
              </Button>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (!searchEnabled) {
    return (
      <div className="rounded-card border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-serif text-xl font-bold text-ink">Món gợi ý</h2>
        <p className="mt-2 text-sm text-muted">Khi đã chọn đủ nguyên liệu, bấm Tìm món để xem gợi ý.</p>
      </div>
    );
  }

  /* =========================================================================
     CHẾ ĐỘ STUDIO: TÍCH HỢP GỌN TRỰC TIẾP DƯỚI KHUNG NGUYÊN LIỆU
     ========================================================================= */
  if (embeddedInStudio) {
    const INITIAL_MISSING_LIMIT = 8;
    const addition = onAddIngredient && studioTab !== 'ready' && !showLoading &&
      !errorMessage && loadedQueryKey === queryKey && loadedSafetyKey === safetyKey
      ? findBasketAddition(items, knownCatalogIngredients, new Set([
          ...selectedIds, ...excludedPantryIds, ...(allergicIngredientIds ?? []),
        ]))
      : undefined;
    const displayedItems =
      studioTab === 'ready'
        ? readyItems
        : studioTab === 'missing'
          ? missingItems
          : items;
    const visibleMissingItems = showAllMissing
      ? missingItems
      : missingItems.slice(0, INITIAL_MISSING_LIMIT);
    const hiddenMissingCount = Math.max(
      0,
      missingItems.length - visibleMissingItems.length
    );

    const selectedCuisineSingle = cuisineCodes[0] ?? '';
    const activeAllergens = (allergicIngredientIds ?? []).map((id) =>
      resolveIngredientNameById(id, allKnownIngredients)
    );
    const hasStudioFilter =
      cuisineCodes.length > 0 ||
      effectiveMaxMinutes !== null ||
      diversify ||
      preferBasket || studioTab !== 'all';

    return (
      <div className="space-y-4" aria-busy={showLoading}>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <h1 className="min-w-0 flex-1 font-serif text-[24px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">
            Món gợi ý
          </h1>
          {onOpenCookOptions && (
            <button
              type="button"
              data-testid="results-cook-options-btn"
              onClick={onOpenCookOptions}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-[13.5px] font-semibold text-ink transition-colors hover:border-primary hover:bg-[#FFFAF6] hover:text-primary sm:min-h-[40px] sm:px-4 sm:text-[14px]"
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Gia vị &amp; Thời gian</span>
            </button>
          )}
        </div>

        {/* Thông báo đọc màn hình gọn, không tốn thêm hộp chrome */}
        <p role="status" aria-live="polite" className="sr-only">
          {showLoading
            ? 'Đang cập nhật danh sách món gợi ý…'
            : `Tìm thấy ${items.length} món: ${readyItems.length} món đủ nguyên liệu bắt buộc, ${missingItems.length} món cần bổ sung.`}
        </p>

        {activeAllergens.length > 0 && (
          <div
            role="status"
            data-testid="active-allergy-shield"
            className="flex flex-wrap items-center gap-2 rounded-control border border-olive-border bg-olive-soft px-3.5 py-2 text-[13px] text-olive-text"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-olive" aria-hidden="true" />
            <span>
              <strong>Đang bảo vệ dị ứng:</strong> Đã ẩn các công thức chứa{' '}
              {activeAllergens.slice(0, 3).join(', ')}
              {activeAllergens.length > 3
                ? ` (+${activeAllergens.length - 3} mục khác)`
                : ''}
              .
            </span>
          </div>
        )}

        {/* Thanh hợp nhất gọn 1 hàng trên Desktop */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="tablist"
              aria-label="Phân nhóm thực đơn gợi ý"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  ['all', 'studio-tab-all', `Tất cả (${items.length})`],
                  [
                    'ready',
                    'studio-tab-ready',
                    `Có thể nấu ngay (${readyItems.length})`,
                  ],
                  [
                    'missing',
                    'studio-tab-missing',
                    `Cần bổ sung (${missingItems.length})`,
                  ],
                ] as const
              ).map(([tabKey, testId, label]) => {
                const active = studioTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    data-testid={testId}
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onKeyDown={(event) => {
                      const keys = ['all', 'ready', 'missing'] as const;
                      const index = keys.indexOf(tabKey);
                      const next = event.key === 'ArrowRight' ? (index + 1) % keys.length : event.key === 'ArrowLeft' ? (index + keys.length - 1) % keys.length : event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1 : -1;
                      if (next < 0) return;
                      event.preventDefault();
                      setStudioTab(keys[next]);
                      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                    }}
                    onClick={() => setStudioTab(tabKey)}
                    className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-control-sm px-2.5 py-1 text-[12.5px] font-semibold tabular-nums transition sm:min-h-[36px] sm:px-3 ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-surface text-muted ring-1 ring-border hover:bg-warm hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {showLoading && (
              <span className="text-[12.5px] font-semibold text-primary">
                Đang cập nhật…
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-expanded={showStudioFilters}
              aria-controls="studio-additional-filters"
              onClick={() => setShowStudioFilters((prev) => !prev)}
              className="fv-filter-chip lg:hidden"
            >
              Lọc thêm
              {cuisineCodes.length || maxTotalMinutes || diversify || preferBasket || allowSubstitutions
                ? ' · Đang bật'
                : ''}{' '}
              {showStudioFilters ? '−' : '+'}
            </button>

            <div
              id="studio-additional-filters"
              className={`${
                showStudioFilters ? 'flex' : 'hidden'
              } flex-wrap items-center gap-1.5 text-[12.5px] lg:flex`}
            >
              <div className="relative inline-flex max-w-full items-center">
                <select
                  aria-label="Lọc theo nền ẩm thực"
                  data-testid="studio-cuisine-select"
                  value={selectedCuisineSingle}
                  onChange={(e) => {
                    const val = e.target.value as CuisineCode | '';
                    setCuisineCodes(val ? [val] : []);
                  }}
                  className="min-h-[44px] max-w-full cursor-pointer appearance-none rounded-control-sm border border-border-strong bg-surface pl-2.5 pr-7 text-[12.5px] font-medium text-ink sm:min-h-[36px]"
                >
                  <option value="">Tất cả món</option>
                  <option value="VN">Món Việt</option>
                  <option value="EU">Món Âu</option>
                  <option value="US">Món Mỹ</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-muted"
                  aria-hidden="true"
                />
              </div>

              {maxCookMinutes === undefined && (
                <div className="relative inline-flex max-w-full items-center">
                  <select
                    aria-label="Giới hạn thời gian nấu tối đa"
                    title="Ẩn hẳn các món có tổng thời gian chế biến vượt quá giới hạn này"
                    data-testid="filter-max-minutes"
                    value={maxTotalMinutes ?? ''}
                    onChange={(e) =>
                      setMaxTotalMinutes(
                        e.target.value
                          ? (Number(e.target.value) as MaxDurationFilter)
                          : null
                      )
                    }
                    className="min-h-[44px] max-w-full cursor-pointer appearance-none rounded-control-sm border border-border-strong bg-surface pl-2.5 pr-7 text-[12.5px] font-medium text-ink sm:min-h-[36px]"
                  >
                    <option value="">Mọi thời gian</option>
                    <option value="15">≤ 15 phút</option>
                    <option value="30">≤ 30 phút</option>
                    <option value="60">≤ 60 phút</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-muted"
                    aria-hidden="true"
                  />
                </div>
              )}

              <label
                data-testid="toggle-mmr-diversify"
                title="Sắp xếp lại danh sách để ưu tiên các cách chế biến đa dạng, tránh lặp nhiều món quá giống nhau"
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-control-sm border px-2.5 py-1 text-[12.5px] font-semibold transition select-none focus-within:ring-2 focus-within:ring-primary sm:min-h-[36px] ${
                  diversify
                    ? 'border-primary bg-primary-soft text-primary-hover'
                    : 'border-border-strong bg-surface text-ink hover:bg-warm/60'
                }`}
              >
                <input
                  type="checkbox"
                  aria-label="Đa dạng hóa thực đơn (MMR)"
                  checked={diversify}
                  onChange={(e) => setDiversify(e.target.checked)}
                  className="sr-only"
                />
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đổi vị</span>
              </label>

              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-control-sm border border-border-strong bg-surface px-2.5 text-sm text-ink">
                <input type="checkbox" checked={preferBasket}
                  onChange={event => setPreferBasket(event.target.checked)} className="accent-primary" />
                Dùng nhiều nguyên liệu trong giỏ
              </label>
              {substitutionsControl}
              {(hasStudioFilter || allowSubstitutions) && (
                <button
                  type="button"
                  data-testid="reset-recommend-filters"
                  onClick={handleResetFilters}
                  className="min-h-[44px] rounded-chip px-2 text-[12.5px] font-semibold text-primary hover:bg-primary-soft sm:min-h-[36px]"
                >
                  Đặt lại
                </button>
              )}
            </div>
          </div>
        </div>

        {blockedNotice}
        {addition && (
          <aside className="flex flex-wrap items-center justify-between gap-2 border-l-4 border-olive bg-olive-soft px-4 py-2 text-sm text-olive-deep">
            <p className="min-w-0 flex-1 basis-52">
              Trong các gợi ý hiện tại, {addition.count} món chỉ còn thiếu <strong>{addition.ingredient.name_vi}</strong>.
            </p>
            <button type="button" data-testid="basket-add-suggestion"
              onClick={() => onAddIngredient?.(addition.ingredient)}
              className="min-h-[44px] rounded-control px-2 font-semibold underline underline-offset-4 hover:bg-surface">
              Đã có, thêm vào giỏ
            </button>
          </aside>
        )}
        {errorMessage && (
          <InlineAlert
            tone="danger"
            data-testid="recommendations-error-alert"
            action={
              <button
                type="button"
                data-testid="recommendations-retry-btn"
                onClick={() => setRetryTick((n) => n + 1)}
                className="min-h-[38px] rounded-chip bg-danger px-4 py-1.5 text-[13px] font-semibold text-white"
              >
                Thử lại
              </button>
            }
          >
            {errorMessage}
          </InlineAlert>
        )}

        {showLoading && items.length === 0 ? (
          <div
            aria-label="Đang tính toán gợi ý món ăn"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <RecipeCardSkeleton key={idx} />
            ))}
          </div>
        ) : errorMessage && items.length === 0 ? null : displayedItems.length === 0 ? (
          <EmptyState
            data-testid="recommendations-empty-state"
            title="Chưa có món ăn khớp bộ lọc hiện tại"
            description="Thử chuyển sang tab Tất cả hoặc nới rộng điều kiện ẩm thực và giới hạn thời gian tối đa (các ràng buộc dị ứng vẫn được giữ an toàn)."
            action={
              <Button variant="primary" onClick={handleResetFilters}>
                Đặt lại bộ lọc hiển thị
              </Button>
            }
          />
        ) : studioTab === 'all' ? (
          <div
            data-testid="recommend-studio-grid"
            className={`space-y-6 transition-opacity duration-150 ${
              isSoftRefreshing ? 'opacity-65' : 'opacity-100'
            }`}
          >
            {/* NHÓM 1 (ƯU TIÊN): CÓ THỂ NẤU NGAY */}
            {readyItems.length > 0 ? (
              <section
                data-testid="studio-ready-group"
                aria-label="Món có thể nấu ngay"
                className="space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-olive-soft text-olive">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-serif text-[20px] font-bold text-ink sm:text-[22px]">
                    Có thể nấu ngay ({readyItems.length})
                  </h2>
                </div>

                {readyItems.length === 1 ? (
                  <div className="w-full">
                    <RecommendationCard
                      item={readyItems[0]}
                      featured
                      compactBadge
                      knownIngredients={allKnownIngredients}
                      onSelectRecipe={onSelectRecipe}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {readyItems.map((item) => (
                      <RecommendationCard
                        key={item.recipe.id}
                        item={item}
                        compactBadge
                        knownIngredients={allKnownIngredients}
                        onSelectRecipe={onSelectRecipe}
                      />
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <div className="rounded-control border border-border bg-canvas px-4 py-3 text-[13px] text-muted">
                Chưa có món nào đủ trọn nguyên liệu bắt buộc — dưới đây là các món
                gần khớp nhất.
              </div>
            )}

            {/* NHÓM 2: CẦN BỔ SUNG NGUYÊN LIỆU (HIỆN TRƯỚC 6 MÓN CHO KHÍT LƯỚI 2/3 CỘT) */}
            {missingItems.length > 0 && (
              <section
                data-testid="studio-missing-group"
                aria-label="Món cần bổ sung nguyên liệu"
                className={
                  readyItems.length > 0
                    ? 'space-y-3.5 border-t border-border pt-5'
                    : 'space-y-3.5'
                }
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-warning-soft text-warning">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-serif text-[20px] font-bold text-ink sm:text-[22px]">
                    Cần bổ sung thêm nguyên liệu ({missingItems.length})
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {visibleMissingItems.map((item) => (
                    <RecommendationCard
                      key={item.recipe.id}
                      item={item}
                      compactMedia
                      compactBadge
                      knownIngredients={allKnownIngredients}
                      onSelectRecipe={onSelectRecipe}
                    />
                  ))}
                </div>

                {hiddenMissingCount > 0 && (
                  <div className="flex justify-center pt-2">
                    <Button
                      variant="outline"
                      size="md"
                      data-testid="show-more-missing-recipes"
                      onClick={() => setShowAllMissing(true)}
                      className="min-h-[44px] px-5"
                    >
                      Xem thêm {hiddenMissingCount} món khác
                    </Button>
                  </div>
                )}
              </section>
            )}
          </div>
        ) : (
          <div
            className={`space-y-4 transition-opacity duration-150 ${
              isSoftRefreshing ? 'opacity-65' : 'opacity-100'
            }`}
          >
            <div
              data-testid="recommend-studio-grid"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {(studioTab === 'missing' ? visibleMissingItems : displayedItems).map((item) => (
                <RecommendationCard
                  key={item.recipe.id}
                  item={item}
                  compactMedia={studioTab === 'missing'}
                  compactBadge
                  knownIngredients={allKnownIngredients}
                  onSelectRecipe={onSelectRecipe}
                />
              ))}
            </div>

            {studioTab === 'missing' && hiddenMissingCount > 0 && (
              <div className="flex justify-center pt-1">
                <Button
                  variant="outline"
                  size="md"
                  data-testid="show-more-missing-recipes"
                  onClick={() => setShowAllMissing(true)}
                  className="min-h-[44px] px-5"
                >
                  Xem thêm {hiddenMissingCount} món khác
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* =========================================================================
     CHẾ ĐỘ ĐỘC LẬP (GIỮ TƯƠNG THÍCH 100% VỚI BÀI TEST ĐƠN VỊ TC-09..TC-35)
     ========================================================================= */
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            Gợi Ý Món Ăn Cho Bữa Hôm Nay
          </h1>
          <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-muted">
            Xếp hạng theo độ phủ nguyên liệu, ưu tiên món chính và thời gian
            mong muốn.
          </p>
        </div>

        <button
          type="button"
          data-testid="back-to-kitchen-btn"
          onClick={onBackToKitchen}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center self-start rounded-control-sm border border-border-strong bg-surface px-4 py-1.5 text-[13px] font-semibold text-primary transition hover:text-ink sm:self-auto"
        >
          ← Chỉnh lại nguyên liệu &amp; gia vị
        </button>
      </div>

      <section
        aria-label="Tinh chỉnh nguyên liệu chính và thời gian mong muốn"
        className="rounded-card border border-border bg-surface px-5 py-4 shadow-card"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="text-[13px] font-semibold text-ink">
              Nguyên liệu đang có (bấm{' '}
              <Star
                className="mx-0.5 inline h-3.5 w-3.5 fill-current text-primary"
                aria-hidden="true"
              />{' '}
              để ưu tiên món chính):
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedIngredients.map((item) => {
                const isMain = mainSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`quick-main-${item.slug}`}
                    aria-pressed={isMain}
                    onClick={() => handleToggleMain(item.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-chip border px-3 py-1 text-[13px] transition ${
                      isMain
                        ? 'border-primary bg-primary-soft font-semibold text-primary-hover'
                        : 'border-border bg-canvas font-medium text-ink'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isMain ? 'fill-current' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.name_vi}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border pt-3 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <p className="mb-2 text-[13px] font-semibold text-ink">
              Ưu tiên thời gian nấu:
            </p>
            <DesiredTimeSelector
              desiredMinutes={desiredMinutes}
              onDesiredMinutesChange={onDesiredMinutesChange}
              testIdPrefix="quick-desired-time"
              activeTone="espresso"
            />
          </div>
        </div>
      </section>

      <RecommendationFilterBar
        cuisineCodes={cuisineCodes}
        onCuisineCodesChange={setCuisineCodes}
        maxTotalMinutes={maxTotalMinutes}
        onMaxTotalMinutesChange={setMaxTotalMinutes}
        includeMissing={includeMissing}
        onIncludeMissingChange={setIncludeMissing}
        diversify={diversify}
        onDiversifyChange={setDiversify}
        onResetFilters={handleResetFilters}
        totalCount={items.length}
        readyCount={readyItems.length}
        missingCount={missingItems.length}
      />

      {substitutionsControl}
      {blockedNotice}
      {errorMessage && (
        <InlineAlert
          tone="danger"
          data-testid="recommendations-error-alert"
          action={
            <button
              type="button"
              data-testid="recommendations-retry-btn"
              onClick={() => setRetryTick((n) => n + 1)}
              className="rounded-chip bg-danger px-4 py-1.5 text-xs font-semibold text-white"
            >
              Thử lại
            </button>
          }
        >
          {errorMessage}
        </InlineAlert>
      )}

      {showLoading && items.length > 0 && <p role="status" className="text-sm text-muted">Đang cập nhật gợi ý với các điều kiện hiện tại…</p>}
      {showLoading && items.length === 0 ? (
        <div aria-label="Đang tải gợi ý món ăn" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <RecipeCardSkeleton key={index} />)}
        </div>
      ) : errorMessage && items.length === 0 ? null : items.length === 0 ? (
        <EmptyState
          data-testid="recommendations-empty-state"
          title="Chưa có công thức khớp điều kiện lọc hiện tại"
          action={
            <Button variant="primary" onClick={handleResetFilters}>
              Đặt lại bộ lọc
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          <section
            data-testid="recommend-ready-section"
            aria-label="Món đủ loại nguyên liệu"
          >
            <h2 className="mb-4 font-serif text-[22px] font-bold text-ink">
              Đủ nguyên liệu ({readyItems.length})
            </h2>
            {readyItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {readyItems.map((item) => (
                  <RecommendationCard
                    key={item.recipe.id}
                    item={item}
                    knownIngredients={allKnownIngredients}
                    onSelectRecipe={onSelectRecipe}
                  />
                ))}
              </div>
            ) : (
              <p
                data-testid="ready-section-empty-note"
                className="text-sm text-muted"
              >
                Chưa có món đủ 100% nguyên liệu.
              </p>
            )}
          </section>

          {includeMissing && missingItems.length > 0 && (
            <section
              data-testid="recommend-missing-section"
              aria-label="Món còn thiếu nguyên liệu"
              className="border-t border-border pt-6"
            >
              <h2 className="mb-4 font-serif text-[22px] font-bold text-ink">
                Cần bổ sung ({missingItems.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {missingItems.map((item) => (
                  <RecommendationCard
                    key={item.recipe.id}
                    item={item}
                    knownIngredients={allKnownIngredients}
                    onSelectRecipe={onSelectRecipe}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
