import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Check,
  Heart,
  History,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  AllergenCode,
  FavoriteView,
  Ingredient,
  PersonalizationStateView,
  ScanSessionSummary,
} from '../../shared/api/types';
import {
  deleteUserScanSession,
  getPersonalizationState,
  listUserFavorites,
  listUserScanSessions,
  resetPersonalizationState,
  seedDemoPersonalization,
} from '../../shared/api/userFeaturesApi';
import { useAuth } from './AuthContext';

const ALLERGEN_OPTIONS: { code: AllergenCode; label: string }[] = [
  { code: 'shellfish', label: 'Giáp xác (Tôm, Cua đồng, Mực)' },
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

export interface UserProfileViewProps {
  catalogIngredients: Ingredient[];
  onSelectRecipe: (recipeId: string) => void;
  onOpenAuthModal: () => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  catalogIngredients,
  onSelectRecipe,
  onOpenAuthModal,
}) => {
  const { user, preferences, savePreferences, signOut, toggleFavorite } =
    useAuth();

  const [allergicIds, setAllergicIds] = useState<string[]>([]);
  const [favoriteIngIds, setFavoriteIngIds] = useState<string[]>([]);
  const [excludedAllergens, setExcludedAllergens] = useState<AllergenCode[]>(
    []
  );
  const [equipmentList, setEquipmentList] = useState<string[]>([
    'stove',
    'pan',
    'pot',
    'oven',
  ]);
  const [useEquipmentFilter, setUseEquipmentFilter] = useState(false);

  const [favorites, setFavorites] = useState<FavoriteView[]>([]);
  const [scanSessions, setScanSessions] = useState<ScanSessionSummary[]>([]);
  const [persState, setPersState] = useState<PersonalizationStateView | null>(
    null
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [confirmDeleteScanId, setConfirmDeleteScanId] = useState<string | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!preferences) return;
    setAllergicIds(preferences.allergic_ingredient_ids);
    setFavoriteIngIds(preferences.favorite_ingredient_ids);
    setExcludedAllergens(preferences.excluded_allergen_ids ?? []);
    if (preferences.available_equipment !== null) {
      setUseEquipmentFilter(true);
      setEquipmentList(preferences.available_equipment);
    } else {
      setUseEquipmentFilter(false);
    }
  }, [preferences]);

  const loadPersonalData = async () => {
    if (!user) return;
    const [favRes, scanRes, lrRes] = await Promise.all([
      listUserFavorites(50, 0).catch(() => null),
      listUserScanSessions(20, 0).catch(() => null),
      getPersonalizationState().catch(() => null),
    ]);
    if (favRes) setFavorites(favRes.items);
    if (scanRes) setScanSessions(scanRes.items);
    if (lrRes) setPersState(lrRes);
  };

  useEffect(() => {
    void loadPersonalData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) {
    return (
      <section
        data-testid="profile-guest-prompt"
        className="mx-auto max-w-2xl rounded-[24px] bg-[#FFF8F0] p-8 text-center shadow-[0_12px_30px_rgba(24,21,18,0.06)]"
      >
        <h1 className="font-serif text-3xl font-bold text-[#181512]">
          Hồ sơ Bếp & Cá nhân hóa
        </h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-[#4A4037]">
          Đăng nhập để thiết lập danh sách dị ứng, dụng cụ bếp, nguyên liệu yêu
          thích (P), quản lý lịch sử quét và theo dõi mô hình Hồi quy Logistic
          cá nhân hóa.
        </p>
        <button
          type="button"
          data-testid="profile-open-login-btn"
          onClick={onOpenAuthModal}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#B4490E] px-6 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#963B0A]"
        >
          Đăng nhập ngay
        </button>
      </section>
    );
  }

  const nonPantryIngredients = catalogIngredients.filter(
    (ing) => ing.category !== 'pantry' && ing.is_active
  );

  const toggleItem = <T extends string>(
    list: T[],
    value: T,
    setter: (next: T[]) => void
  ) => {
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
    );
  };

  const handleSavePrefs = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      await savePreferences({
        allergic_ingredient_ids: allergicIds,
        favorite_ingredient_ids: favoriteIngIds,
        excluded_allergen_ids: excludedAllergens,
        available_equipment: useEquipmentFilter ? equipmentList : null,
      });
      setSaveMessage(
        'Đã lưu hồ sơ sở thích, nhóm dị ứng và thiết bị bếp thành công.'
      );
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Không thể lưu hồ sơ cá nhân.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveFavorite = async (recipeId: string) => {
    await toggleFavorite(recipeId);
    setFavorites((prev) => prev.filter((item) => item.recipe_id !== recipeId));
  };

  const handleConfirmDeleteScan = async (scanId: string) => {
    await deleteUserScanSession(scanId);
    setScanSessions((prev) => prev.filter((s) => s.id !== scanId));
    setConfirmDeleteScanId(null);
  };

  const handleResetLR = async () => {
    try {
      const next = await resetPersonalizationState();
      setPersState(next);
      setSaveMessage('Đã đặt lại trọng số mô hình cá nhân hóa LR về trạng thái ban đầu.');
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Không thể đặt lại mô hình cá nhân hóa.'
      );
    }
  };

  const handleSeedDemoLR = async () => {
    try {
      const next = await seedDemoPersonalization();
      setPersState(next);
      setSaveMessage('Đã nạp 6 tín hiệu đánh giá mẫu và kích hoạt mô hình LR 18 chiều.');
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Không thể nạp dữ liệu học thử.'
      );
    }
  };

  const topLearnedFeatures = Object.entries(persState?.theta_by_feature ?? {})
    .filter(([k]) => k !== 'bias')
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 6);

  return (
    <section data-testid="user-profile-view" className="space-y-8 py-2">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CDB9A2] pb-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#181512]">
            Hồ sơ Bếp của {user.displayName}
          </h1>
          <p className="mt-1 text-[13.5px] text-[#595047]">
            {user.email} · Vai trò:{' '}
            <strong>{user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</strong>
          </p>
        </div>
        <button
          type="button"
          data-testid="logout-btn"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#CDB9A2] bg-[#FFF8F0] px-4 py-2 text-[13px] font-semibold text-[#4A4037] transition hover:border-[#B4490E] hover:text-[#B4490E]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Đăng xuất</span>
        </button>
      </div>

      {/* 1. Preferences: Allergens, Equipment, Favorite Ingredients */}
      <div className="rounded-[22px] bg-[#FFF8F0] p-6 shadow-[0_10px_28px_rgba(24,21,18,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#B4490E]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-bold text-[#181512]">
              An toàn Dị ứng, Dụng cụ Bếp & Khẩu vị (TP 04 + P)
            </h2>
          </div>
          <button
            type="button"
            data-testid="save-preferences-btn"
            disabled={isSaving}
            onClick={handleSavePrefs}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#B4490E] px-5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#963B0A] disabled:opacity-60"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{isSaving ? 'Đang lưu...' : 'Lưu thiết lập'}</span>
          </button>
        </div>

        {saveMessage && (
          <p
            data-testid="preferences-save-status"
            className="mt-3 rounded-[12px] bg-[#EFE2D2] px-3.5 py-2 text-[13px] font-medium text-[#181512]"
          >
            {saveMessage}
          </p>
        )}

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Allergen Groups */}
          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#595047]">
              Nhóm dị ứng cần chặn cứng (DietOK)
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {ALLERGEN_OPTIONS.map((opt) => {
                const active = excludedAllergens.includes(opt.code);
                return (
                  <button
                    key={opt.code}
                    type="button"
                    data-testid={`allergen-toggle-${opt.code}`}
                    onClick={() =>
                      toggleItem(
                        excludedAllergens,
                        opt.code,
                        setExcludedAllergens
                      )
                    }
                    className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition ${
                      active
                        ? 'bg-[#9F2D19] text-white'
                        : 'border border-[#D9C7B2] bg-white text-[#4A4037] hover:border-[#9F2D19]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kitchen Equipment */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.06em] text-[#595047]">
                <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Thiết bị bếp sẵn có (EquipOK)</span>
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-[#4A4037]">
                <input
                  type="checkbox"
                  data-testid="toggle-equipment-filter"
                  checked={useEquipmentFilter}
                  onChange={(e) => setUseEquipmentFilter(e.target.checked)}
                />
                <span>Áp dụng lọc thiết bị</span>
              </label>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((eq) => {
                const active = equipmentList.includes(eq.code);
                return (
                  <button
                    key={eq.code}
                    type="button"
                    disabled={!useEquipmentFilter}
                    data-testid={`equipment-toggle-${eq.code}`}
                    onClick={() =>
                      toggleItem(equipmentList, eq.code, setEquipmentList)
                    }
                    className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition disabled:opacity-45 ${
                      active && useEquipmentFilter
                        ? 'bg-[#181512] text-white'
                        : 'border border-[#D9C7B2] bg-white text-[#4A4037]'
                    }`}
                  >
                    {eq.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Favorite Ingredients for MCDA P(r) */}
        <div className="mt-6 border-t border-[#E6D7C5] pt-5">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#595047]">
            Nguyên liệu yêu thích (tính tiêu chí P — tối đa 10 điểm MCDA)
          </h3>
          <div className="mt-2.5 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {nonPantryIngredients.map((ing) => {
              const active = favoriteIngIds.includes(ing.id);
              return (
                <button
                  key={ing.id}
                  type="button"
                  data-testid={`fav-ing-toggle-${ing.slug}`}
                  onClick={() =>
                    toggleItem(favoriteIngIds, ing.id, setFavoriteIngIds)
                  }
                  className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                    active
                      ? 'bg-[#B4490E] text-white'
                      : 'border border-[#D9C7B2] bg-white text-[#4A4037] hover:border-[#B4490E]'
                  }`}
                >
                  {ing.name_vi}
                </button>
              );
            })}
          </div>
        </div>

        {/* Specific Allergic Ingredients */}
        <div className="mt-5 border-t border-[#E6D7C5] pt-5">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#595047]">
            Nguyên liệu cụ thể bị dị ứng / không ăn được
          </h3>
          <div className="mt-2.5 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {nonPantryIngredients.map((ing) => {
              const active = allergicIds.includes(ing.id);
              return (
                <button
                  key={ing.id}
                  type="button"
                  data-testid={`allergic-ing-toggle-${ing.slug}`}
                  onClick={() =>
                    toggleItem(allergicIds, ing.id, setAllergicIds)
                  }
                  className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                    active
                      ? 'bg-[#9F2D19] text-white'
                      : 'border border-[#D9C7B2] bg-white text-[#4A4037] hover:border-[#9F2D19]'
                  }`}
                >
                  {ing.name_vi}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. LR Personalization Engine State (TP 08) */}
      <div
        data-testid="lr-personalization-panel"
        className="rounded-[22px] bg-[#FFF8F0] p-6 shadow-[0_10px_28px_rgba(24,21,18,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-[#B4490E]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-bold text-[#181512]">
              Mô hình Cá nhân hóa Hồi quy Logistic 18 chiều (TP 08)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="seed-demo-lr-btn"
              onClick={handleSeedDemoLR}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE2D2] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#181512] transition hover:bg-[#E2CEB7]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B4490E]" aria-hidden="true" />
              <span>Nạp mẫu học thử (Demo)</span>
            </button>
            <button
              type="button"
              data-testid="reset-lr-btn"
              onClick={handleResetLR}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C7B2] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#595047] transition hover:border-[#9F2D19] hover:text-[#9F2D19]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đặt lại trọng số</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[14px] bg-[#EFE2D2]/60 p-3.5">
            <span className="text-[11.5px] font-bold uppercase text-[#595047]">
              Tín hiệu đã học (N_u)
            </span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#181512] tabular-nums">
              {persState?.feedback_count ?? 0}
            </p>
          </div>
          <div className="rounded-[14px] bg-[#EFE2D2]/60 p-3.5">
            <span className="text-[11.5px] font-bold uppercase text-[#595047]">
              Trạng thái Cold-Start
            </span>
            <p className="mt-1 text-[14px] font-bold text-[#181512]">
              {persState && !persState.is_cold_start
                ? 'Đang cá nhân hóa chủ động'
                : 'Khởi động lạnh (cần >= 5 đánh giá)'}
            </p>
          </div>
          <div className="rounded-[14px] bg-[#EFE2D2]/60 p-3.5">
            <span className="text-[11.5px] font-bold uppercase text-[#595047]">
              Hệ số trộn (lambda_pers)
            </span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#B4490E] tabular-nums">
              {((persState?.effective_lambda ?? 0) * 100).toFixed(1)}%
            </p>
          </div>
        </div>

        {topLearnedFeatures.length > 0 && (
          <div className="mt-4">
            <p className="text-[12px] font-semibold text-[#595047]">
              Các đặc trưng khẩu vị nổi bật đã học:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {topLearnedFeatures.map(([feat, val]) => (
                <span
                  key={feat}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums ${
                    val >= 0
                      ? 'bg-[#E5EFE3] text-[#1F5623]'
                      : 'bg-[#F8E4E0] text-[#9F2D19]'
                  }`}
                >
                  {feat}: {val >= 0 ? '+' : ''}
                  {val.toFixed(3)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Favorites & Opt-in Scan History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[22px] bg-[#FFF8F0] p-6 shadow-[0_10px_28px_rgba(24,21,18,0.06)]">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B4490E]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-bold text-[#181512]">
              Công thức Yêu thích ({favorites.length})
            </h2>
          </div>
          {favorites.length === 0 ? (
            <p className="mt-3 text-[13px] text-[#595047]">
              Chưa có công thức yêu thích nào. Nhấn biểu tượng Trái tim trong
              trang chi tiết món ăn để lưu lại.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#EADFD2]">
              {favorites.map((fav) => (
                <li
                  key={fav.recipe_id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(fav.recipe_id)}
                    className="text-left text-[13.5px] font-semibold text-[#181512] hover:text-[#B4490E]"
                  >
                    {fav.recipe.name_vi}
                  </button>
                  <button
                    type="button"
                    aria-label={`Bỏ thích ${fav.recipe.name_vi}`}
                    onClick={() => handleRemoveFavorite(fav.recipe_id)}
                    className="text-[12px] font-medium text-[#9F2D19] hover:underline"
                  >
                    Gỡ bỏ
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[22px] bg-[#FFF8F0] p-6 shadow-[0_10px_28px_rgba(24,21,18,0.06)]">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#B4490E]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-bold text-[#181512]">
              Lịch sử Quét AI Opt-in ({scanSessions.length})
            </h2>
          </div>
          <p className="mt-1 text-[12px] text-[#595047]">
            Hệ thống chỉ lưu metadata nhận diện khi bạn chủ động bật lưu, tuyệt
            đối không lưu ảnh gốc hay dữ liệu EXIF/GPS.
          </p>
          {scanSessions.length === 0 ? (
            <p className="mt-3 text-[13px] text-[#595047]">
              Chưa có phiên quét nào được lưu.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#EADFD2]">
              {scanSessions.map((ss) => (
                <li key={ss.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold text-[#181512]">
                        Phiên {ss.id.slice(0, 8)} · {ss.detection_count} vùng
                        nhận diện
                      </p>
                      <p className="text-[11.5px] text-[#6B5E52]">
                        Model: {ss.model_version}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteScanId(ss.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E5C8BF] px-2.5 py-1 text-[12px] font-medium text-[#9F2D19] hover:bg-[#FCECE8]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Xóa</span>
                    </button>
                  </div>
                  {confirmDeleteScanId === ss.id && (
                    <div
                      role="alert"
                      className="mt-2 rounded-[12px] border border-[#E5B8AC] bg-[#FDF1EE] p-3 text-[12px] text-[#7D2111]"
                    >
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Xóa phiên quét sẽ xóa đồng thời phản hồi gắn trực tiếp
                          với phiên quét này (TC-28).
                        </span>
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmDeleteScan(ss.id)}
                          className="rounded-full bg-[#9F2D19] px-3 py-1 text-[11.5px] font-semibold text-white"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteScanId(null)}
                          className="rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-[#4A4037]"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
