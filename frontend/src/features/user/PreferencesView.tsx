import { ActionToast } from '../../shared/ui/ActionToast';
import { useRequestScope } from '../../shared/utils/useRequestScope';
import { useUnsavedChanges } from '../../shared/utils/useUnsavedChanges';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  Heart,
  LogOut,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRound,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  getMyPreferences,
  updateMyPreferences,
} from '../../shared/api/preferencesApi';
import { searchMainIngredients } from '../../shared/api/ingredientsApi';
import { AllergenCode, Ingredient, UserPreferencesView } from '../../shared/api/types';
import { PersonalizationPanel } from './PersonalizationPanel';
import {
  PersonalSpaceLayout,
  PersonalTabKey,
} from '../../shared/components/PersonalSpaceLayout';
import {
  Button,
  EmptyState,
  InlineAlert,
} from '../../shared/ui';

export interface PreferencesViewProps {
  catalogMainIngredients: Ingredient[];
  pantryIngredients: Ingredient[];
  initialPreferences?: UserPreferencesView | null;
  onPreferencesSaved?: (saved: UserPreferencesView) => void;
  isVerifiedAdmin?: boolean;
  onOpenAdmin?: () => void;
  onBackHome?: () => void;
  favoritesCount?: number;
  onNavigateSpace?: (space: PersonalTabKey) => void;
}

const ALLERGEN_OPTIONS: { code: AllergenCode; label: string }[] = [
  { code: 'shellfish', label: 'Tôm, cua và nhuyễn thể' },
  { code: 'egg', label: 'Trứng gia cầm' },
  { code: 'soy', label: 'Đậu nành (Đậu hũ)' },
  { code: 'fish', label: 'Cá và nước mắm' },
  { code: 'milk', label: 'Sữa & Phô mai, Bơ' },
  { code: 'gluten', label: 'Gluten (Mì Ý, Bánh mì)' },
  { code: 'peanut', label: 'Đậu phộng (Lạc)' },
];

const EQUIPMENT_OPTIONS: { code: string; label: string }[] = [
  { code: 'stove', label: 'Bếp nấu' },
  { code: 'pan', label: 'Chảo xào / rán' },
  { code: 'pot', label: 'Nồi canh / kho / hấp' },
  { code: 'oven', label: 'Lò nướng' },
];

function normalizeSearchVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

function preferenceSignature(
  allergic: string[],
  pantry: string[],
  favorites: string[],
  allergens: AllergenCode[],
  equipment: string[] | null
) {
  return JSON.stringify(
    [...([allergic, pantry, favorites, allergens].map((ids) => [...new Set(ids)].sort())), equipment === null ? null : [...new Set(equipment)].sort()]
  );
}

export const PreferencesView: React.FC<PreferencesViewProps> = ({
  catalogMainIngredients,
  pantryIngredients,
  initialPreferences = null,
  onPreferencesSaved,
  isVerifiedAdmin = false,
  onOpenAdmin,
  onBackHome,
  favoritesCount,
  onNavigateSpace,
}) => {
  const { user, isAuthenticated, openAuthModal, signOut } = useAuth();
  const { start } = useRequestScope(user?.id ?? 'guest');
  const [retryTick, setRetryTick] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [searchErrors, setSearchErrors] = useState({ allergy: false, favorite: false });
  const [allergicIds, setAllergicIds] = useState<string[]>(
    () => initialPreferences?.allergic_ingredient_ids ?? []
  );
  const [kitchenSpiceIds, setKitchenSpiceIds] = useState<string[]>(
    () => initialPreferences?.kitchen_spice_ids ?? []
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(
    () => initialPreferences?.favorite_ingredient_ids ?? []
  );
  const [allergenCodes, setAllergenCodes] = useState<AllergenCode[]>(initialPreferences?.excluded_allergen_ids ?? []);
  const [equipment, setEquipment] = useState<string[] | null>(initialPreferences?.available_equipment ?? null);
  const [baselineSnapshot, setBaselineSnapshot] = useState<{
    allergic: string[];
    spices: string[];
    favorites: string[];
    allergens: AllergenCode[];
    equipment: string[] | null;
  }>(() => ({
    allergic: initialPreferences?.allergic_ingredient_ids ?? [],
    spices: initialPreferences?.kitchen_spice_ids ?? [],
    favorites: initialPreferences?.favorite_ingredient_ids ?? [],
    allergens: initialPreferences?.excluded_allergen_ids ?? [],
    equipment: initialPreferences?.available_equipment ?? null,
  }));

  const [allergyQuery, setAllergyQuery] = useState('');
  const [allergyDropdownOpen, setAllergyDropdownOpen] = useState(false);
  const [allergyActiveIdx, setAllergyActiveIdx] = useState(-1);
  const allergyWrapperRef = useRef<HTMLDivElement | null>(null);
  const [allergyRemoteResults, setAllergyRemoteResults] = useState<
    Ingredient[]
  >([]);
  const [favoriteQuery, setFavoriteQuery] = useState('');
  const [favoriteDropdownOpen, setFavoriteDropdownOpen] = useState(false);
  const [favoriteActiveIdx, setFavoriteActiveIdx] = useState(-1);
  const favoriteWrapperRef = useRef<HTMLDivElement | null>(null);
  const [favoriteRemoteResults, setFavoriteRemoteResults] = useState<
    Ingredient[]
  >([]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        allergyWrapperRef.current &&
        !allergyWrapperRef.current.contains(event.target as Node)
      ) {
        setAllergyDropdownOpen(false);
        setAllergyActiveIdx(-1);
      }
      if (
        favoriteWrapperRef.current &&
        !favoriteWrapperRef.current.contains(event.target as Node)
      ) {
        setFavoriteDropdownOpen(false);
        setFavoriteActiveIdx(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const [savedSignature, setSavedSignature] = useState<string | null>(() =>
    initialPreferences
      ? preferenceSignature(
          initialPreferences.allergic_ingredient_ids,
          initialPreferences.kitchen_spice_ids,
          initialPreferences.favorite_ingredient_ids,
          initialPreferences.excluded_allergen_ids ?? [],
          initialPreferences.available_equipment ?? null
        )
      : null
  );
  const currentSignature = preferenceSignature(
    allergicIds,
    kitchenSpiceIds,
    favoriteIds,
    allergenCodes,
    equipment
  );
  const isDirty = savedSignature !== null && currentSignature !== savedSignature;

  const draftSignature = useRef('');
  draftSignature.current = currentSignature;

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const { markSaved: markPreferencesSaved } = useUnsavedChanges(
    savedSignature !== null ? `preferences:${user?.id ?? 'guest'}` : null,
    currentSignature,
    isSaving,
    savedSignature ?? undefined,
    'Bạn có thay đổi hồ sơ chưa lưu. Rời trang và bỏ các thay đổi?'
  );

  const activePantryItems = useMemo(
    () =>
      pantryIngredients.filter(
        (item) => item.category === 'pantry' && item.is_active
      ),
    [pantryIngredients]
  );

  const allKnownById = useMemo(() => {
    const map = new Map<string, Ingredient>();
    for (const item of [
      ...catalogMainIngredients,
      ...activePantryItems,
      ...allergyRemoteResults,
      ...favoriteRemoteResults,
    ]) {
      map.set(item.id, item);
    }
    return map;
  }, [
    catalogMainIngredients,
    activePantryItems,
    allergyRemoteResults,
    favoriteRemoteResults,
  ]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setAllergicIds([]);
      setKitchenSpiceIds([]);
      setFavoriteIds([]);
      setAllergenCodes([]);
      setEquipment(null);
      setStatusBanner(null);
      return;
    }

    if (isDirty && !loadError) return;
    const preserveDraft = isDirty;
    const initialSignature = draftSignature.current;
    let isCancelled = false;
    setLoadError(false);
    const controller = new AbortController();
    if (!initialPreferences) {
      setIsLoading(true);
    }
    setStatusBanner(null);

    getMyPreferences(controller.signal)
      .then((prefs) => {
        if (isCancelled || controller.signal.aborted || draftSignature.current !== initialSignature) return;
        const validPantrySet = new Set(activePantryItems.map((p) => p.id));
        const normalizedSpices =
          validPantrySet.size > 0
            ? prefs.kitchen_spice_ids.filter((id) => validPantrySet.has(id))
            : prefs.kitchen_spice_ids;
        if (!preserveDraft) {
          setAllergicIds(prefs.allergic_ingredient_ids);
          setKitchenSpiceIds(normalizedSpices);
          setFavoriteIds(prefs.favorite_ingredient_ids);
          setAllergenCodes(prefs.excluded_allergen_ids ?? []);
          setEquipment(prefs.available_equipment ?? null);
        }
        setBaselineSnapshot({
          allergic: prefs.allergic_ingredient_ids,
          spices: normalizedSpices,
          favorites: prefs.favorite_ingredient_ids,
          allergens: prefs.excluded_allergen_ids ?? [],
          equipment: prefs.available_equipment ?? null,
        });
        const loadedSig = preferenceSignature(
          prefs.allergic_ingredient_ids,
          normalizedSpices,
          prefs.favorite_ingredient_ids,
          prefs.excluded_allergen_ids ?? [],
          prefs.available_equipment ?? null
        );
        setSavedSignature(loadedSig);
        markPreferencesSaved(loadedSig);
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
        setLoadError(true);
        setStatusBanner({
          tone: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Không thể tải hồ sơ cá nhân hóa lúc này.',
        });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id, activePantryItems, retryTick]);

  useEffect(() => {
    const controller = new AbortController();
    const trimmed = allergyQuery.trim();
    setAllergyRemoteResults([]);
    setSearchErrors((prev) => ({ ...prev, allergy: false }));
    if (!trimmed) return;
    const timer = window.setTimeout(() => {
      searchMainIngredients(trimmed, 12, 0, controller.signal)
        .then((res) => { if (!controller.signal.aborted) setAllergyRemoteResults(res.items); })
        .catch(() => { if (!controller.signal.aborted) setSearchErrors((prev) => ({ ...prev, allergy: true })); });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [allergyQuery]);

  useEffect(() => {
    const controller = new AbortController();
    const trimmed = favoriteQuery.trim();
    setFavoriteRemoteResults([]);
    setSearchErrors((prev) => ({ ...prev, favorite: false }));
    if (!trimmed) return;
    const timer = window.setTimeout(() => {
      searchMainIngredients(trimmed, 12, 0, controller.signal)
        .then((res) => { if (!controller.signal.aborted) setFavoriteRemoteResults(res.items); })
        .catch(() => { if (!controller.signal.aborted) setSearchErrors((prev) => ({ ...prev, favorite: true })); });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [favoriteQuery]);

  const filterCandidates = (
    query: string,
    remoteList: Ingredient[],
    excludedSet: Set<string>
  ): Ingredient[] => {
    const norm = normalizeSearchVi(query);
    if (!norm) return [];
    const merged = Array.from(
      new Map(
        [...remoteList, ...catalogMainIngredients].map(
          (it) => [it.id, it] as const
        )
      ).values()
    );
    return merged
      .filter(
        (it) =>
          it.is_active &&
          !excludedSet.has(it.id) &&
          (normalizeSearchVi(it.name_vi).includes(norm) ||
            normalizeSearchVi(it.slug.replace(/-/g, ' ')).includes(norm))
      )
      .slice(0, 8);
  };

  const allergyCandidates = filterCandidates(
    allergyQuery,
    allergyRemoteResults,
    new Set(allergicIds)
  );
  const favoriteCandidates = filterCandidates(
    favoriteQuery,
    favoriteRemoteResults,
    new Set(favoriteIds)
  );

  const handleTogglePantrySpice = (pantryId: string) => {
    setKitchenSpiceIds((prev) =>
      prev.includes(pantryId)
        ? prev.filter((id) => id !== pantryId)
        : [...prev, pantryId]
    );
    setStatusBanner(null);
  };

  const handleDiscardDraft = () => {
    setAllergicIds(baselineSnapshot.allergic);
    setKitchenSpiceIds(baselineSnapshot.spices);
    setFavoriteIds(baselineSnapshot.favorites);
    setAllergenCodes(baselineSnapshot.allergens);
    setEquipment(baselineSnapshot.equipment);
    setStatusBanner(null);
  };

  const handleSave = async () => {
    if (!isDirty || isSaving || loadError || isLoading) return;
    const request = start('save', false);
    if (!request) return;
    setIsSaving(true);
    setStatusBanner(null);

    try {
      const validPantrySet = new Set(activePantryItems.map((p) => p.id));
      const cleanSpices =
        validPantrySet.size > 0
          ? kitchenSpiceIds.filter((id) => validPantrySet.has(id))
          : kitchenSpiceIds;

      const saved = await updateMyPreferences({
        allergic_ingredient_ids: Array.from(new Set(allergicIds)),
        kitchen_spice_ids: Array.from(new Set(cleanSpices)),
        favorite_ingredient_ids: Array.from(new Set(favoriteIds)),
        excluded_allergen_ids: allergenCodes,
        available_equipment: equipment,
      }, request.signal);
      if (!request.isCurrent()) return;
      setAllergicIds(saved.allergic_ingredient_ids);
      setKitchenSpiceIds(saved.kitchen_spice_ids);
      setFavoriteIds(saved.favorite_ingredient_ids);
      setAllergenCodes(saved.excluded_allergen_ids ?? []);
      setEquipment(saved.available_equipment ?? null);
      setBaselineSnapshot({
        allergic: saved.allergic_ingredient_ids,
        spices: saved.kitchen_spice_ids,
        favorites: saved.favorite_ingredient_ids,
        allergens: saved.excluded_allergen_ids ?? [],
        equipment: saved.available_equipment ?? null,
      });
      const savedSig = preferenceSignature(
        saved.allergic_ingredient_ids,
        saved.kitchen_spice_ids,
        saved.favorite_ingredient_ids,
        saved.excluded_allergen_ids ?? [],
        saved.available_equipment ?? null
      );
      setSavedSignature(savedSig);
      markPreferencesSaved(savedSig);
      onPreferencesSaved?.(saved);
      setStatusBanner({
        tone: 'success',
        text: 'Đã lưu hồ sơ vị giác và bộ lọc dị ứng cá nhân thành công.',
      });
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setStatusBanner({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể lưu thay đổi hồ sơ cá nhân hóa.',
      });
    } finally {
      if (request.isCurrent()) setIsSaving(false);
      request.finish();
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <section data-testid="preferences-guest-prompt" className="py-10">
        <EmptyState
          icon={<UserRound className="h-6 w-6" aria-hidden="true" />}
          title="Hồ sơ vị giác & Dị ứng cá nhân"
          description="Đăng nhập để thiết lập nguyên liệu cần tránh, gia vị sẵn có trong bếp và nguyên liệu yêu thích cho mọi lần gợi ý món ăn."
          action={
            <Button
              variant="primary"
              data-testid="preferences-open-auth-btn"
              onClick={() => openAuthModal('signin')}
            >
              Đăng nhập để thiết lập
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <section data-testid="preferences-view">
      <ActionToast message={statusBanner?.tone === 'success' ? statusBanner.text : null} />
      <PersonalSpaceLayout
        activeSpace="preferences"
        title="Hồ sơ & Vị giác cá nhân"
        description="Thiết lập nguyên liệu cần tránh, gia vị cơ bản và khẩu vị ưu tiên để áp dụng tự động khi tìm món."
        favoritesCount={favoritesCount}
        onNavigateSpace={onNavigateSpace}
        onBackHome={onBackHome}
      >
        {loadError && <InlineAlert tone="danger" action={<Button size="sm" variant="outline" onClick={() => setRetryTick((n) => n + 1)}>Thử tải lại hồ sơ</Button>}>Chưa đồng bộ được hồ sơ. Tải lại thành công trước khi lưu thay đổi.</InlineAlert>}
        {(searchErrors.allergy || searchErrors.favorite) && <InlineAlert tone="warning">Chưa tìm được nguyên liệu từ máy chủ. Các gợi ý hiện có chỉ lấy từ danh mục đã tải; hãy nhập lại để tìm lại khi có kết nối.</InlineAlert>}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="h-52 animate-pulse rounded-card bg-skeleton lg:col-span-4" />
            <div className="space-y-4 lg:col-span-8">
              <div className="h-44 animate-pulse rounded-card bg-skeleton" />
              <div className="h-44 animate-pulse rounded-card bg-skeleton" />
            </div>
          </div>
        ) : (
          <>
            {/* Tóm tắt gọn 1 dòng trên mobile để đưa ngay thiết lập dị ứng/gia vị lên vị trí đầu */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface px-3.5 py-2.5 text-[12.5px] tabular-nums lg:hidden">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold text-danger">
                  Tránh: {allergicIds.length}
                </span>
                <span aria-hidden="true" className="text-border-hover">
                  ·
                </span>
                <span className="font-semibold text-olive-strong">
                  Gia vị: {kitchenSpiceIds.length}/{activePantryItems.length || 5}
                </span>
                <span aria-hidden="true" className="text-border-hover">
                  ·
                </span>
                <span className="font-semibold text-primary">
                  Yêu thích: {favoriteIds.length}
                </span>
              </div>
              {isDirty && (
                <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11.5px] font-bold text-warning">
                  Chưa lưu
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              {/* CỘT TÓM TẮT & TÀI KHOẢN: XẾP SAU TRÊN MOBILE ĐỂ ƯU TIÊN THIẾT LẬP VỊ GIÁC */}
              <aside className="order-2 rounded-card border border-border bg-surface p-5 shadow-card lg:order-1 lg:sticky lg:top-20 lg:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-[18px] font-bold text-ink">
                    Tóm tắt quy tắc cá nhân
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                      isDirty
                        ? 'bg-warning-soft text-warning'
                        : 'bg-olive-soft text-olive-strong'
                    }`}
                  >
                    {loadError ? 'Chưa đồng bộ' : isDirty ? 'Chưa lưu' : 'Đã đồng bộ'}
                  </span>
                </div>
                <p className="mt-1 truncate text-[12.5px] text-muted">
                  Tài khoản: {user.email}
                </p>

                <dl className="mt-3.5 divide-y divide-border rounded-control border border-border bg-canvas px-3.5 py-2 text-[13px] tabular-nums">
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted">Nguyên liệu cần tránh</dt>
                    <dd className="font-bold text-danger">
                      {allergicIds.length} mục
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted">Gia vị bếp sẵn có</dt>
                    <dd className="font-bold text-olive-strong">
                      {kitchenSpiceIds.length}/{activePantryItems.length || 5}{' '}
                      loại
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted">Nguyên liệu yêu thích</dt>
                    <dd className="font-bold text-primary">
                      {favoriteIds.length} mục
                    </dd>
                  </div>
                </dl>

                <nav
                  aria-label="Đi nhanh các mục hồ sơ"
                  className="mt-4 hidden gap-1 border-t border-border pt-3 text-[13.5px] font-medium lg:grid"
                >
                  <a
                    href="#profile-avoid"
                    className="flex min-h-[38px] items-center justify-between rounded-chip px-2.5 text-ink transition hover:bg-canvas hover:text-danger"
                  >
                    <span>1. Dị ứng &amp; kiêng tuyệt đối</span>
                    <span aria-hidden="true">→</span>
                  </a>
                  <a
                    href="#profile-pantry"
                    className="flex min-h-[38px] items-center justify-between rounded-chip px-2.5 text-ink transition hover:bg-canvas hover:text-olive"
                  >
                    <span>2. Tủ gia vị sẵn có</span>
                    <span aria-hidden="true">→</span>
                  </a>
                  <a
                    href="#profile-favorites"
                    className="flex min-h-[38px] items-center justify-between rounded-chip px-2.5 text-ink transition hover:bg-canvas hover:text-primary"
                  >
                    <span>3. Nguyên liệu yêu thích</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </nav>

                <div className="mt-4 space-y-2 border-t border-border pt-4">
                  {isVerifiedAdmin && onOpenAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      data-testid="preferences-open-admin-btn"
                      leftIcon={
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      }
                      onClick={onOpenAdmin}
                    >
                      Vào hệ thống Quản trị CMS
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="preferences-signout-btn"
                    leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => void signOut()}
                    className="w-full border-border bg-canvas text-muted hover:border-danger hover:bg-danger-soft hover:text-danger"
                  >
                    Đăng xuất tài khoản
                  </Button>
                </div>
              </aside>

              {/* CỘT THIẾT LẬP CHÍNH: ƯU TIÊN LÊN ĐẦU TRÊN MOBILE */}
              <div className="order-1 space-y-5 lg:order-2 lg:col-span-8">
              {/* KHỐI 1: DỊ ỨNG & KIÊNG TUYỆT ĐỐI (DANGER — LOẠI TRỪ CỨNG) */}
              <div
                id="profile-avoid"
                className="rounded-card border border-danger-border bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-control-sm bg-danger-soft text-danger">
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="font-serif text-[21px] font-bold text-ink">
                      Nguyên liệu dị ứng hoặc kiêng tuyệt đối
                    </h2>
                  </div>
                  <span className="rounded-chip border border-danger-border bg-danger-soft px-2.5 py-1 text-[12px] font-semibold text-danger">
                    Loại trừ cứng khỏi gợi ý
                  </span>
                </div>

                <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                  Áp dụng chung cho cả thực phẩm gây dị ứng và nguyên liệu bạn
                  chủ động kiêng ăn: hệ thống sẽ ẩn hoàn toàn các công thức có
                  chứa những nguyên liệu này trong danh mục.
                </p>

                <div className="mt-3 flex items-start gap-2 rounded-control-sm border border-warning-border bg-warning-soft px-3.5 py-2.5 text-[12.5px] leading-relaxed text-warning">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <span>
                    Lưu ý an toàn: Bộ lọc dựa trên danh mục nguyên liệu chuẩn của
                    công thức, không thể kiểm soát phụ gia ẩn trong gia vị đóng
                    gói hoặc nhiễm chéo khi sơ chế. Vui lòng luôn kiểm tra kỹ
                    nhãn thành phần thực tế.
                  </span>
                </div>

                <fieldset className="mt-4" disabled={isSaving || isLoading || loadError}>
                  <legend className="mb-2 text-[13px] font-semibold text-muted">
                    Chọn nhanh nhóm dị ứng phổ biến
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGEN_OPTIONS.map(({ code, label }) => {
                      const active = allergenCodes.includes(code);
                      return (
                        <label
                          key={code}
                          className={`inline-flex min-h-[40px] cursor-pointer select-none items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium transition focus-within:ring-2 focus-within:ring-danger ${
                            active
                              ? 'border-danger-border bg-danger-soft font-semibold text-danger'
                              : 'border-border bg-canvas text-ink hover:border-danger-border hover:bg-danger-soft/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            data-testid={'allergen-toggle-' + code}
                            checked={active}
                            onChange={({ target }) => {
                              setStatusBanner(null);
                              setAllergenCodes((current) =>
                                target.checked
                                  ? [...current, code]
                                  : current.filter((item) => item !== code)
                              );
                            }}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                              active
                                ? 'bg-danger text-white'
                                : 'border border-border-strong bg-surface text-transparent'
                            }`}
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                          <span>{label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div ref={allergyWrapperRef} className="relative mt-4 max-w-lg">
                  <div className="fv-search-control flex min-h-[46px] items-center gap-2 rounded-control border border-border-strong bg-surface px-3.5 py-1.5">
                    <Search
                      className="h-4 w-4 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={
                        allergyDropdownOpen && allergyQuery.trim().length > 0
                      }
                      aria-controls="allergic-search-listbox"
                      aria-activedescendant={
                        allergyDropdownOpen &&
                        allergyActiveIdx >= 0 &&
                        allergyCandidates[allergyActiveIdx]
                          ? `allergy-opt-${allergyCandidates[allergyActiveIdx].id}`
                          : undefined
                      }
                      data-testid="allergic-search-input"
                      aria-label="Tìm nguyên liệu dị ứng"
                      value={allergyQuery}
                      onFocus={() => {
                        if (allergyQuery.trim()) setAllergyDropdownOpen(true);
                      }}
                      onChange={(e) => {
                        setAllergyQuery(e.target.value);
                        setAllergyDropdownOpen(Boolean(e.target.value.trim()));
                        setAllergyActiveIdx(-1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setAllergyDropdownOpen(false);
                          setAllergyActiveIdx(-1);
                          return;
                        }
                        if (!allergyCandidates.length) return;
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          setAllergyDropdownOpen(true);
                          setAllergyActiveIdx(
                            (prev) => (prev + 1) % allergyCandidates.length
                          );
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          setAllergyDropdownOpen(true);
                          setAllergyActiveIdx((prev) =>
                            prev <= 0 ? allergyCandidates.length - 1 : prev - 1
                          );
                        } else if (e.key === 'Enter' && allergyActiveIdx >= 0) {
                          e.preventDefault();
                          const target = allergyCandidates[allergyActiveIdx];
                          if (target) {
                            setAllergicIds((prev) =>
                              prev.includes(target.id)
                                ? prev
                                : [...prev, target.id]
                            );
                            setAllergyQuery('');
                            setAllergyDropdownOpen(false);
                            setAllergyActiveIdx(-1);
                            setStatusBanner(null);
                          }
                        }
                      }}
                      placeholder="Gõ tên nguyên liệu cần tránh (VD: tôm, đậu phộng, cà chua)..."
                      className="fv-search-input w-full border-0 bg-transparent p-0 text-[14px] text-ink placeholder:text-muted focus:outline-none"
                    />
                  </div>

                  {allergyDropdownOpen && allergyQuery.trim().length > 0 && (
                    <div className="absolute left-0 right-0 z-dropdown mt-1.5 overflow-hidden rounded-control border border-border bg-surface shadow-popover">
                      {allergyCandidates.length > 0 ? (
                        <ul
                          id="allergic-search-listbox"
                          role="listbox"
                          aria-label="Danh sách nguyên liệu dị ứng phù hợp"
                          data-testid="allergic-search-dropdown"
                          className="max-h-60 divide-y divide-border overflow-y-auto"
                        >
                          {allergyCandidates.map((cand, idx) => (
                            <li key={cand.id} role="presentation">
                              <button
                                id={`allergy-opt-${cand.id}`}
                                type="button"
                                role="option"
                                aria-selected={allergyActiveIdx === idx}
                                data-testid={`add-allergic-option-${cand.slug}`}
                                onClick={() => {
                                  setAllergicIds((prev) =>
                                    prev.includes(cand.id)
                                      ? prev
                                      : [...prev, cand.id]
                                  );
                                  setAllergyQuery('');
                                  setAllergyDropdownOpen(false);
                                  setAllergyActiveIdx(-1);
                                  setStatusBanner(null);
                                }}
                                className={`flex min-h-[44px] w-full items-center justify-between px-4 py-2 text-left text-[14px] font-medium text-ink transition ${
                                  allergyActiveIdx === idx
                                    ? 'bg-danger-soft'
                                    : 'hover:bg-danger-soft'
                                }`}
                              >
                                <span>{cand.name_vi}</span>
                                <span className="text-[12.5px] font-semibold text-danger">
                                  + Đưa vào danh sách tránh
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : !searchErrors.allergy ? (
                        <p
                          role="status"
                          data-testid="allergic-search-empty"
                          className="px-4 py-3 text-[13px] leading-relaxed text-warning"
                        >
                          Không tìm thấy &ldquo;{allergyQuery.trim()}&rdquo;
                          trong danh mục nguyên liệu chuẩn của FoodVision (hoặc
                          đã có trong danh sách tránh). Với thành phần chưa có
                          trong hệ thống, hãy kiểm tra kỹ bảng nguyên liệu từng
                          món trước khi nấu.
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  {allergicIds.length === 0 ? (
                    <span className="text-[13.5px] text-muted">
                      Chưa có nguyên liệu nào trong danh sách cần tránh.
                    </span>
                  ) : (
                    allergicIds.map((id) => {
                      const item = allKnownById.get(id);
                      const slug = item?.slug ?? id;
                      return (
                        <span
                          key={id}
                          data-testid={`allergic-chip-${slug}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-chip border border-danger-border bg-danger-soft pl-3 pr-1 text-[13.5px] font-semibold text-danger sm:min-h-[38px]"
                        >
                          <Ban
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {item?.name_vi ?? `Nguyên liệu (${id.slice(0, 6)})`}
                          </span>
                          <button
                            type="button"
                            aria-label={`Bỏ kiêng ${item?.name_vi ?? id}`}
                            onClick={() => {
                              setAllergicIds((prev) =>
                                prev.filter((val) => val !== id)
                              );
                              setStatusBanner(null);
                            }}
                            className="inline-flex h-11 w-10 items-center justify-center rounded-[6px] hover:bg-danger-soft-hover sm:h-8 sm:w-8"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>
              </div>

              {/* KHỐI 2: TỦ GIA VỊ CƠ BẢN SẴN CÓ (OLIVE — AVAILABILITY) */}
              <div
                id="profile-pantry"
                className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-control-sm bg-olive-soft text-olive">
                      <Utensils className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="font-serif text-[21px] font-bold text-ink">
                      Tủ gia vị cơ bản sẵn có
                    </h2>
                  </div>
                  <span className="rounded-chip border border-olive-border bg-olive-soft px-2.5 py-1 text-[12px] font-semibold text-olive-strong">
                    Đối chiếu sẵn trong bếp
                  </span>
                </div>

                <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                  Đánh dấu các gia vị luôn có sẵn để hệ thống mặc định tính là
                  đã đủ khi đối chiếu công thức.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {activePantryItems.map((spice) => {
                    const isChecked = kitchenSpiceIds.includes(spice.id);
                    return (
                      <button
                        key={spice.id}
                        type="button"
                        data-testid={`pref-spice-toggle-${spice.slug}`}
                        aria-pressed={isChecked}
                        onClick={() => handleTogglePantrySpice(spice.id)}
                        className={`flex min-h-[46px] items-center justify-between gap-2 rounded-control-sm border px-3.5 py-2 text-left text-[14px] font-medium transition ${
                          isChecked
                            ? 'border-olive-border bg-olive-soft text-ink'
                            : 'border-dashed border-border-strong bg-canvas text-muted hover:border-ink'
                        }`}
                      >
                        <span className="font-semibold">{spice.name_vi}</span>
                        {isChecked ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-olive-strong">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Có sẵn</span>
                          </span>
                        ) : (
                          <span className="text-[12px] font-semibold text-warning">
                            Đang hết
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* KHỐI 3: NGUYÊN LIỆU YÊU THÍCH THƯỜNG DÙNG (BRAND — SOFT PREFERENCE) */}
              <div
                id="profile-favorites"
                className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-control-sm bg-primary-soft text-primary">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="font-serif text-[21px] font-bold text-ink">
                      Nguyên liệu yêu thích thường dùng
                    </h2>
                  </div>
                  <span className="rounded-chip border border-brand-border bg-primary-soft px-2.5 py-1 text-[12px] font-semibold text-primary-hover">
                    Cộng điểm ưu tiên khẩu vị
                  </span>
                </div>

                <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                  Các công thức sử dụng những nguyên liệu này sẽ được cộng thêm
                  điểm ưu tiên ở tiêu chí khẩu vị quen thuộc.
                </p>

                <div ref={favoriteWrapperRef} className="relative mt-4 max-w-lg">
                  <div className="fv-search-control flex min-h-[46px] items-center gap-2 rounded-control border border-border-strong bg-surface px-3.5 py-1.5">
                    <Search
                      className="h-4 w-4 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={
                        favoriteDropdownOpen && favoriteQuery.trim().length > 0
                      }
                      aria-controls="favorite-ing-search-listbox"
                      aria-activedescendant={
                        favoriteDropdownOpen &&
                        favoriteActiveIdx >= 0 &&
                        favoriteCandidates[favoriteActiveIdx]
                          ? `fav-ing-opt-${favoriteCandidates[favoriteActiveIdx].id}`
                          : undefined
                      }
                      data-testid="favorite-ing-search-input"
                      aria-label="Tìm nguyên liệu yêu thích"
                      value={favoriteQuery}
                      onFocus={() => {
                        if (favoriteQuery.trim()) setFavoriteDropdownOpen(true);
                      }}
                      onChange={(e) => {
                        setFavoriteQuery(e.target.value);
                        setFavoriteDropdownOpen(Boolean(e.target.value.trim()));
                        setFavoriteActiveIdx(-1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setFavoriteDropdownOpen(false);
                          setFavoriteActiveIdx(-1);
                          return;
                        }
                        if (!favoriteCandidates.length) return;
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          setFavoriteDropdownOpen(true);
                          setFavoriteActiveIdx(
                            (prev) => (prev + 1) % favoriteCandidates.length
                          );
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          setFavoriteDropdownOpen(true);
                          setFavoriteActiveIdx((prev) =>
                            prev <= 0 ? favoriteCandidates.length - 1 : prev - 1
                          );
                        } else if (e.key === 'Enter' && favoriteActiveIdx >= 0) {
                          e.preventDefault();
                          const target = favoriteCandidates[favoriteActiveIdx];
                          if (target) {
                            setFavoriteIds((prev) =>
                              prev.includes(target.id)
                                ? prev
                                : [...prev, target.id]
                            );
                            setFavoriteQuery('');
                            setFavoriteDropdownOpen(false);
                            setFavoriteActiveIdx(-1);
                            setStatusBanner(null);
                          }
                        }
                      }}
                      placeholder="Gõ tên nguyên liệu bạn thích (VD: đậu hũ, thịt bò)..."
                      className="fv-search-input w-full border-0 bg-transparent p-0 text-[14px] text-ink placeholder:text-muted focus:outline-none"
                    />
                  </div>

                  {favoriteDropdownOpen && favoriteQuery.trim().length > 0 && (
                    <div className="absolute left-0 right-0 z-dropdown mt-1.5 overflow-hidden rounded-control border border-border bg-surface shadow-popover">
                      {favoriteCandidates.length > 0 ? (
                        <ul
                          id="favorite-ing-search-listbox"
                          role="listbox"
                          aria-label="Danh sách nguyên liệu yêu thích phù hợp"
                          data-testid="favorite-ing-search-dropdown"
                          className="max-h-60 divide-y divide-border overflow-y-auto"
                        >
                          {favoriteCandidates.map((cand, idx) => (
                            <li key={cand.id} role="presentation">
                              <button
                                id={`fav-ing-opt-${cand.id}`}
                                type="button"
                                role="option"
                                aria-selected={favoriteActiveIdx === idx}
                                data-testid={`add-favorite-ing-option-${cand.slug}`}
                                onClick={() => {
                                  setFavoriteIds((prev) =>
                                    prev.includes(cand.id)
                                      ? prev
                                      : [...prev, cand.id]
                                  );
                                  setFavoriteQuery('');
                                  setFavoriteDropdownOpen(false);
                                  setFavoriteActiveIdx(-1);
                                  setStatusBanner(null);
                                }}
                                className={`flex min-h-[44px] w-full items-center justify-between px-4 py-2 text-left text-[14px] font-medium text-ink transition ${
                                  favoriteActiveIdx === idx
                                    ? 'bg-primary-soft/60'
                                    : 'hover:bg-canvas'
                                }`}
                              >
                                <span>{cand.name_vi}</span>
                                <span className="text-[12.5px] font-semibold text-primary">
                                  + Thêm vào yêu thích
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : !searchErrors.favorite ? (
                        <p
                          role="status"
                          data-testid="favorite-ing-search-empty"
                          className="px-4 py-3 text-[13px] text-muted"
                        >
                          Chưa tìm thấy nguyên liệu khớp &ldquo;
                          {favoriteQuery.trim()}&rdquo; (hoặc đã có trong danh
                          sách yêu thích).
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  {favoriteIds.length === 0 ? (
                    <span className="text-[13.5px] text-muted">
                      Chưa chọn nguyên liệu ưu tiên nào.
                    </span>
                  ) : (
                    favoriteIds.map((id) => {
                      const item = allKnownById.get(id);
                      const slug = item?.slug ?? id;
                      return (
                        <span
                          key={id}
                          data-testid={`favorite-ing-chip-${slug}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-chip border border-brand-border bg-primary-soft pl-3 pr-1 text-[13.5px] font-semibold text-primary-hover sm:min-h-[38px]"
                        >
                          <Heart
                            className="h-3.5 w-3.5 shrink-0 fill-current"
                            aria-hidden="true"
                          />
                          <span>
                            {item?.name_vi ?? `Nguyên liệu (${id.slice(0, 6)})`}
                          </span>
                          <button
                            type="button"
                            aria-label={`Bỏ yêu thích ${item?.name_vi ?? id}`}
                            onClick={() => {
                              setFavoriteIds((prev) =>
                                prev.filter((val) => val !== id)
                              );
                              setStatusBanner(null);
                            }}
                            className="inline-flex h-11 w-10 items-center justify-center rounded-[6px] hover:bg-primary-soft-hover sm:h-8 sm:w-8"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>
              </div>

              <fieldset className="rounded-card border border-border bg-surface p-5" disabled={isSaving || isLoading || loadError}>
                <legend className="px-1 font-semibold text-ink">Thiết bị bếp</legend>
                <label className="flex min-h-[44px] items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={equipment !== null} onChange={({ target }) => {
                    setStatusBanner(null);
                    setEquipment(target.checked ? EQUIPMENT_OPTIONS.map(({ code }) => code) : null);
                  }} />
                  Chỉ gợi ý món dùng thiết bị tôi có
                </label>
                {equipment !== null && EQUIPMENT_OPTIONS.map(({ code, label }) => (
                  <label key={code} className="inline-flex min-h-[44px] items-center gap-2 pr-4 text-sm text-ink">
                    <input type="checkbox" data-testid={'equipment-toggle-' + code} checked={equipment.includes(code)} onChange={({ target }) => {
                      setStatusBanner(null);
                      setEquipment((current) => {
                        if (current === null) return current;
                        return target.checked ? [...current, code] : current.filter((item) => item !== code);
                      });
                    }} />
                    {label}
                  </label>
                ))}
              </fieldset>

              <PersonalizationPanel ownerId={user?.id ?? ''} allowDemo={import.meta.env.DEV && isVerifiedAdmin} />

              {/* THANH LƯU GẦN KHU VỰC THAO TÁC (STICKY SAVEBAR KHI CÓ THAY ĐỔI) */}
              <div
                className={`rounded-card border p-4 transition sm:px-5 ${
                  isDirty
                    ? 'sticky bottom-3 z-20 border-primary bg-surface shadow-popover'
                    : 'border-border bg-surface shadow-card'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      role="status"
                      className={`text-[14px] font-semibold ${
                        isDirty ? 'text-primary' : 'text-olive'
                      }`}
                    >
                      {isSaving
                        ? 'Đang lưu thay đổi hồ sơ…'
                        : isDirty
                          ? 'Bạn có thay đổi chưa lưu'
                          : 'Hồ sơ đã đồng bộ'}
                    </p>
                    {statusBanner && (
                      <p
                        role={statusBanner.tone === 'error' ? 'alert' : 'status'}
                        data-testid="preferences-status-banner"
                        className={`mt-1 text-[13.5px] font-medium ${
                          statusBanner.tone === 'success'
                            ? 'text-olive-text'
                            : 'text-danger'
                        }`}
                      >
                        {statusBanner.text}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isDirty && (
                      <Button
                        variant="outline"
                        size="md"
                        disabled={isSaving}
                        leftIcon={
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        }
                        onClick={handleDiscardDraft}
                      >
                        Hoàn tác
                      </Button>
                    )}

                    <Button
                      variant="primary"
                      size="md"
                      data-testid="save-preferences-btn"
                      disabled={isSaving || !isDirty || isLoading || loadError}
                      isLoading={isSaving}
                      onClick={() => void handleSave()}
                    >
                      {isSaving ? 'Đang lưu thay đổi...' : 'Lưu hồ sơ cá nhân'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
            </div>
          </>
        )}
      </PersonalSpaceLayout>
    </section>
  );
};
