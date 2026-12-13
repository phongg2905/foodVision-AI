import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useUnsavedChanges } from '../../shared/utils/useUnsavedChanges';
import { ConfirmDialog, ConfirmDialogHost, InlineAlert } from '../../shared/ui';
import { useRequestScope } from '../../shared/utils/useRequestScope';
import { ActionToast } from '../../shared/ui/ActionToast';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, Link2, Plus, Search, Trash2, X } from 'lucide-react';
import { ApiClientError } from '../../shared/api/client';
import {
  createAdminIngredient,
  listAdminIngredients,
  listAdminNutritionTags,
  patchAdminIngredient,
  setIngredientNutritionTags,
} from '../../shared/api/adminApi';
import {
  Ingredient,
  IngredientCategory,
  NutritionTag,
} from '../../shared/api/types';
import {
  AdminHeaderStatus,
  AdminLoadErrorBar,
  AdminPaginationBar,
} from './AdminCmsPrimitives';

const INGREDIENTS_PAGE_SIZE = 50;

interface DraftTagMappingRow {
  nutrition_tag_id: string;
  source_url: string;
  note: string;
}

export interface AdminIngredientsSectionProps {
  onMutated?: () => void;
}

const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  vegetable: 'Rau củ',
  protein: 'Đạm / Thịt trứng',
  seafood: 'Hải sản',
  spice: 'Gia vị tươi',
  pantry: 'Gia vị cơ bản (Pantry)',
  other: 'Khác',
};

export const AdminIngredientsSection: React.FC<
  AdminIngredientsSectionProps
> = ({ onMutated }) => {
  const { start, pending } = useRequestScope();
  const [loadError, setLoadError] = useState(false);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [total, setTotal] = useState(0);
  const [pageOffset, setPageOffset] = useState(0);
  const [tags, setTags] = useState<NutritionTag[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    IngredientCategory | 'all'
  >('all');
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error';
    code?: string;
    text: string;
  } | null>(null);
  const [pendingDeactivateIng, setPendingDeactivateIng] =
    useState<Ingredient | null>(null);

  // Hộp thoại Tạo nguyên liệu (chỉ mở khi bấm nút)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newNameVi, setNewNameVi] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newCategory, setNewCategory] =
    useState<IngredientCategory>('vegetable');
  const [newAliases, setNewAliases] = useState('');

  // Hộp thoại Gán nhãn dinh dưỡng cho nguyên liệu đang chọn (hỗ trợ nhiều nhãn cùng lúc)
  const [mappingIngredient, setMappingIngredient] = useState<Ingredient | null>(
    null
  );
  const [tagMappingRows, setTagMappingRows] = useState<DraftTagMappingRow[]>([]);

  const { requestDiscard } = useUnsavedChanges(
    isCreateOpen ? 'create' : mappingIngredient?.id ?? null,
    JSON.stringify(
      isCreateOpen
        ? [newNameVi, newSlug, newCategory, newAliases]
        : tagMappingRows
    ),
    pending.has('write')
  );
  const dialogRef = useManagedDialog(
    isCreateOpen || Boolean(mappingIngredient),
    () =>
      requestDiscard(() => {
        setIsCreateOpen(false);
        setMappingIngredient(null);
      })
  );

  const reloadData = async (
    query = searchQ,
    cat: IngredientCategory | 'all' = categoryFilter,
    nextOffset = pageOffset
  ) => {
    const request = start('read', true);
    if (!request) return;
    setLoadError(false);
    setBanner((prev) => (prev?.tone === 'error' ? null : prev));
    setIsLoading(true);
    try {
      const [ingRes, tagRes] = await Promise.all([
        listAdminIngredients(
          query,
          cat === 'all' ? null : cat,
          INGREDIENTS_PAGE_SIZE,
          nextOffset,
          request.signal
        ),
        listAdminNutritionTags(request.signal),
      ]);
      if (!request.isCurrent()) return;
      setIngredients(ingRes.items);
      setTotal(ingRes.total);
      setTags(tagRes);
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setLoadError(true);
      setBanner({
        tone: 'error',
        code: err instanceof ApiClientError ? err.code : undefined,
        text:
          err instanceof Error
            ? err.message
            : 'Không thể tải danh mục nguyên liệu.',
      });
    } finally {
      if (request.isCurrent()) {
        setIsLoading(false);
      }

      request.finish();
    }
  };

  useEffect(() => {
    void reloadData('', 'all', 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openMapTagModal = (ing: Ingredient) => {
    setBanner(null);
    setMappingIngredient(ing);
    setTagMappingRows([
      {
        nutrition_tag_id: tags[0]?.id ?? '',
        source_url: '',
        note: '',
      },
    ]);
  };

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const aliases = newAliases
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const created = await createAdminIngredient({
        name_vi: newNameVi.trim(),
        slug: newSlug.trim(),
        category: newCategory,
        is_active: true,
        aliases,
      }, request.signal);
      if (!request.isCurrent()) return;
      setNewNameVi('');
      setNewSlug('');
      setNewAliases('');
      setIsCreateOpen(false);
      setBanner({
        tone: 'success',
        text: `Đã tạo nguyên liệu "${created.name_vi}" (${created.slug}).`,
      });
      await reloadData(searchQ, categoryFilter, pageOffset);
      if (!request.isCurrent()) return;
      onMutated?.();
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setBanner({
        tone: 'error',
        code: err instanceof ApiClientError ? err.code : undefined,
        text:
          err instanceof Error ? err.message : 'Không thể tạo nguyên liệu mới.',
      });
    } finally { request.finish(); }
  };

  const handleToggleActive = async (item: Ingredient) => {
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const updated = await patchAdminIngredient(item.id, {
        is_active: !item.is_active,
      }, request.signal);
      if (!request.isCurrent()) return;
      setBanner({
        tone: 'success',
        text: `Đã cập nhật trạng thái nguyên liệu "${updated.name_vi}".`,
      });
      await reloadData(searchQ, categoryFilter, pageOffset);
      if (!request.isCurrent()) return;
      onMutated?.();
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setBanner({
        tone: 'error',
        code: err instanceof ApiClientError ? err.code : undefined,
        text:
          err instanceof Error
            ? err.message
            : 'Không thể thay đổi trạng thái hoạt động của nguyên liệu.',
      });
    } finally { request.finish(); }
  };

  const handleRequestToggleActive = (item: Ingredient) => {
    if (item.is_active) {
      setPendingDeactivateIng(item);
      return;
    }
    void handleToggleActive(item);
  };

  const handleMapNutritionTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mappingIngredient) return;
    const validRows = tagMappingRows.filter(
      (r) => r.nutrition_tag_id && r.source_url.trim().length > 0
    );
    if (validRows.length === 0) {
      setBanner({
        tone: 'error',
        text: 'Vui lòng chọn ít nhất một nhãn dinh dưỡng và nhập đường dẫn dẫn chứng hợp lệ.',
      });
      return;
    }
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      await setIngredientNutritionTags(
        mappingIngredient.id,
        {
          tags: validRows.map((row) => ({
            nutrition_tag_id: row.nutrition_tag_id,
            source_url: row.source_url.trim(),
            note: row.note.trim() || null,
          })),
        },
        request.signal
      );
      if (!request.isCurrent()) return;
      const targetName = mappingIngredient.name_vi;
      setTagMappingRows([]);
      setMappingIngredient(null);
      setBanner({
        tone: 'success',
        text: `Đã cập nhật ${validRows.length} nhãn dinh dưỡng kèm dẫn chứng khoa học cho "${targetName}".`,
      });
      onMutated?.();
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setBanner({
        tone: 'error',
        code: err instanceof ApiClientError ? err.code : undefined,
        text:
          err instanceof Error
            ? err.message
            : 'Không thể gán nhãn dinh dưỡng (kiểm tra định dạng URL HTTP/HTTPS).',
      });
    } finally {
      request.finish();
    }
  };

  const createModalNode = isCreateOpen ? (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-ing-modal-title"
      className="fv-dialog-overlay fixed inset-0 z-modal flex items-center justify-center bg-cms-ink/45 p-4 backdrop-blur-[1px]"
    >
      <form
        onSubmit={handleCreateIngredient}
        data-testid="admin-create-ingredient-form"
        className="fv-dialog-panel relative w-full max-w-lg space-y-4 rounded-card border border-cms-border-strong bg-cms-panel p-6 text-cms-ink shadow-[0_24px_56px_rgba(24,21,18,0.24)]"
      >
        <button
          type="button"
          aria-label="Đóng hộp thoại"
          onClick={() => requestDiscard(() => setIsCreateOpen(false))}
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-muted hover:bg-cms-chip hover:text-cms-ink sm:right-4 sm:top-4 sm:h-9 sm:w-9"
          disabled={pending.has('write')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <h2
          id="create-ing-modal-title"
          className="pr-10 text-[19px] font-bold text-cms-ink"
        >
          Thêm nguyên liệu chuẩn &amp; từ đồng nghĩa
        </h2>

        {banner?.tone === 'error' && (
          <InlineAlert tone="danger">{banner.text}</InlineAlert>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="block text-[13px] font-semibold text-cms-ink">
            Tên nguyên liệu
            <input
              type="text"
              required
              data-testid="admin-ing-name-input"
              value={newNameVi}
              onChange={(e) => setNewNameVi(e.target.value)}
              placeholder="VD: Mướp hương"
              className="mt-1 min-h-[40px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal" disabled={pending.has('write')}
            />
          </label>

          <label className="block text-[13px] font-semibold text-cms-ink">
            Slug định danh
            <input
              type="text"
              required
              data-testid="admin-ing-slug-input"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              placeholder="muop-huong"
              className="mt-1 min-h-[40px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal" disabled={pending.has('write')}
            />
          </label>
        </div>

        <label className="block text-[13px] font-semibold text-cms-ink">
          Phân nhóm thực phẩm
          <select
            data-testid="admin-ing-category-select"
            value={newCategory}
            onChange={(e) =>
              setNewCategory(e.target.value as IngredientCategory)
            }
            className="mt-1 min-h-[40px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal" disabled={pending.has('write')}
          >
            {(Object.keys(CATEGORY_LABELS) as IngredientCategory[]).map(
              (cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              )
            )}
          </select>
        </label>

        <label className="block text-[13px] font-semibold text-cms-ink">
          Từ đồng nghĩa vùng miền (phân tách bằng dấu phẩy)
          <input
            type="text"
            data-testid="admin-ing-aliases-input"
            value={newAliases}
            onChange={(e) => setNewAliases(e.target.value)}
            placeholder="trái mướp, mướp ta"
            className="mt-1 min-h-[40px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal" disabled={pending.has('write')}
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-[12.5px] text-cms-muted" role="status">
            {pending.has('write') ? 'Đang lưu…' : ''}
          </span>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => requestDiscard(() => setIsCreateOpen(false))}
              className="min-h-[44px] rounded-chip border border-cms-control-border px-4 text-[13px] font-semibold text-cms-ink sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Hủy
            </button>
            <button
              type="submit"
              data-testid="admin-create-ing-submit"
              className="min-h-[44px] rounded-chip bg-cms-primary px-5 text-[13px] font-semibold text-white hover:bg-cms-primary-hover sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Tạo nguyên liệu
            </button>
          </div>
        </div>
      </form>
    </div>
  ) : null;

  const mapTagModalNode = mappingIngredient ? (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-tag-modal-title"
      className="fv-dialog-overlay fixed inset-0 z-modal flex items-center justify-center bg-cms-ink/45 p-4 backdrop-blur-[1px]"
    >
      <form
        onSubmit={handleMapNutritionTag}
        data-testid="admin-map-nutrition-form"
        className="fv-dialog-panel relative w-full max-w-xl space-y-4 rounded-card border border-cms-border-strong bg-cms-panel p-6 text-cms-ink shadow-[0_24px_56px_rgba(24,21,18,0.24)]"
      >
        <button
          type="button"
          aria-label="Đóng hộp thoại"
          onClick={() => requestDiscard(() => setMappingIngredient(null))}
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-muted hover:bg-cms-chip hover:text-cms-ink sm:right-4 sm:top-4 sm:h-9 sm:w-9"
          disabled={pending.has('write')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="pr-10">
          <h2
            id="map-tag-modal-title"
            className="text-[19px] font-bold text-cms-ink"
          >
            Gán nhãn dinh dưỡng định tính
          </h2>
          <p className="mt-0.5 text-[13px] text-cms-muted">
            Nguyên liệu đang chọn:{' '}
            <strong className="font-semibold text-cms-ink">
              {mappingIngredient.name_vi}
            </strong>
          </p>
        </div>

        <p className="flex items-start gap-2 rounded-control-sm border border-cms-border-strong bg-cms-subtle px-3.5 py-2.5 text-[12.5px] leading-relaxed text-cms-body">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cms-primary" aria-hidden="true" />
          <span>
            Lưu biểu mẫu này sẽ cập nhật trọn bộ danh sách nhãn dinh dưỡng của{' '}
            <strong className="font-semibold text-cms-ink">
              {mappingIngredient.name_vi}
            </strong>
            . Bạn có thể thêm nhiều nhãn trước khi bấm lưu để không ghi đè mất
            nhãn khác.
          </span>
        </p>

        {banner?.tone === 'error' && (
          <InlineAlert tone="danger">{banner.text}</InlineAlert>
        )}

        <div className="max-h-[46vh] space-y-3 overflow-y-auto pr-1">
          {tagMappingRows.map((row, idx) => (
            <div
              key={`map-row-${idx}`}
              className="space-y-3 rounded-control-sm border border-cms-divider bg-cms-surface p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold uppercase tracking-wide text-cms-muted">
                  Nhãn #{idx + 1}
                </span>
                {tagMappingRows.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Xóa dòng nhãn ${idx + 1}`}
                    onClick={() =>
                      setTagMappingRows((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    disabled={pending.has('write')}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-muted hover:bg-cms-chip hover:text-cms-danger sm:h-8 sm:w-8"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <label className="block text-[13px] font-semibold text-cms-ink">
                Nhãn dinh dưỡng
                <select
                  data-testid={
                    idx === 0 ? 'admin-map-tag-select' : `admin-map-tag-select-${idx}`
                  }
                  value={row.nutrition_tag_id}
                  onChange={(e) =>
                    setTagMappingRows((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, nutrition_tag_id: e.target.value }
                          : item
                      )
                    )
                  }
                  className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
                  disabled={pending.has('write')}
                >
                  {tags.map((tag) => (
                    <option key={tag.id} value={tag.id}>
                      {tag.name_vi} ({tag.code})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[13px] font-semibold text-cms-ink">
                Đường dẫn dẫn chứng khoa học (HTTP/HTTPS bắt buộc)
                <input
                  type="url"
                  required
                  data-testid={
                    idx === 0
                      ? 'admin-map-source-url-input'
                      : `admin-map-source-url-input-${idx}`
                  }
                  value={row.source_url}
                  onChange={(e) =>
                    setTagMappingRows((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, source_url: e.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="https://fdc.nal.usda.gov/food-details/..."
                  className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
                  disabled={pending.has('write')}
                />
              </label>

              <label className="block text-[13px] font-semibold text-cms-ink">
                Ghi chú biên tập (tùy chọn)
                <input
                  type="text"
                  value={row.note}
                  onChange={(e) =>
                    setTagMappingRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, note: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Theo bảng thành phần thực phẩm chuẩn..."
                  className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
                  disabled={pending.has('write')}
                />
              </label>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={pending.has('write') || tags.length === 0}
          onClick={() => {
            const unusedTag =
              tags.find(
                (t) => !tagMappingRows.some((r) => r.nutrition_tag_id === t.id)
              ) ?? tags[0];
            if (!unusedTag) return;
            setTagMappingRows((prev) => [
              ...prev,
              { nutrition_tag_id: unusedTag.id, source_url: '', note: '' },
            ]);
          }}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-chip px-2.5 text-[12.5px] font-semibold text-cms-primary hover:bg-cms-chip hover:underline sm:min-h-[34px]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Thêm nhãn khác cho nguyên liệu này</span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-[12.5px] text-cms-muted" role="status">
            {pending.has('write') ? 'Đang lưu…' : ''}
          </span>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => requestDiscard(() => setMappingIngredient(null))}
              className="min-h-[44px] rounded-chip border border-cms-control-border px-4 text-[13px] font-semibold text-cms-ink sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Hủy
            </button>
            <button
              type="submit"
              data-testid="admin-map-tag-submit"
              className="min-h-[44px] rounded-chip bg-cms-primary px-5 text-[13px] font-semibold text-white hover:bg-cms-primary-hover sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Lưu ánh xạ dinh dưỡng
            </button>
          </div>
        </div>
      </form>
    </div>
  ) : null;

  return (
    <div data-testid="admin-ingredients-section" className="space-y-6">
      <ActionToast message={banner?.tone === 'success' ? banner.text : null} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold tracking-tight text-cms-ink tabular-nums">
              Danh mục Nguyên liệu{isLoading ? '' : ` (${total})`}
            </h1>
            <AdminHeaderStatus
              isWriting={pending.has('write')}
              isLoading={isLoading}
            />
          </div>
          <p className="mt-1 text-[13.5px] text-cms-body">
            Quản lý nguyên liệu chuẩn, từ đồng nghĩa tiếng Việt và ánh xạ dẫn
            chứng dinh dưỡng.
          </p>
        </div>

        <button
          type="button"
          data-testid="admin-open-create-ing-btn"
          onClick={() => {
            setBanner(null);
            setIsCreateOpen(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm bg-cms-primary px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover sm:min-h-[40px]"
          disabled={pending.has('write')}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Thêm nguyên liệu</span>
        </button>
      </div>

      {loadError && (
        <AdminLoadErrorBar
          hasStaleData={ingredients.length > 0}
          disabled={pending.has('write') || isLoading}
          onRetry={() => void reloadData(searchQ, categoryFilter, pageOffset)}
        />
      )}

      {banner?.tone === 'error' && !isCreateOpen && !mappingIngredient && (
        <div
          role="alert"
          data-testid="admin-ingredients-banner"
          data-error-code={banner.code ?? ''}
          className="rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13.5px] text-cms-danger"
        >
          {banner.code && (
            <strong className="mr-2 font-bold">[{banner.code}]</strong>
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-panel border border-cms-border bg-cms-surface">
        <div className="flex flex-col gap-3 border-b border-cms-divider bg-cms-subtle px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <select
            aria-label="Lọc theo phân nhóm"
            value={categoryFilter}
            onChange={(e) => {
              const nextCat = e.target.value as IngredientCategory | 'all';
              setCategoryFilter(nextCat);
              setPageOffset(0);
              void reloadData(searchQ, nextCat, 0);
            }}
            className="min-h-[44px] rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13px] font-medium text-cms-ink sm:min-h-[36px]"
            disabled={pending.has('write')}
          >
            <option value="all">Tất cả phân nhóm</option>
            {(Object.keys(CATEGORY_LABELS) as IngredientCategory[]).map(
              (cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              )
            )}
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPageOffset(0);
              void reloadData(searchQ, categoryFilter, 0);
            }}
            className="flex items-center gap-2"
          >
            <div className="fv-search-control flex min-h-[44px] flex-1 items-center gap-2 rounded-chip border border-cms-input-border bg-cms-input px-3 sm:min-h-[36px] sm:w-64 sm:flex-initial">
              <Search
                className="h-3.5 w-3.5 shrink-0 text-cms-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm nguyên liệu trong quản trị"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Tìm tên, slug hoặc alias..."
                className="fv-search-input min-h-[44px] w-full border-0 bg-transparent p-0 text-[13px] text-cms-ink placeholder:text-cms-muted focus:outline-none sm:min-h-[36px]"
                disabled={pending.has('write')}
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-chip bg-cms-ink px-4 text-[12.5px] font-semibold text-cms-surface sm:min-h-[36px] sm:px-3.5"
              disabled={pending.has('write')}
            >
              Lọc
            </button>
          </form>
        </div>

        {loadError && ingredients.length === 0 ? null : isLoading && ingredients.length === 0 ? (
          <div className="p-6">
            <div className="h-32 animate-pulse rounded-control-sm bg-cms-chip" />
          </div>
        ) : (
          <div role="region" aria-label="Bảng dữ liệu — cuộn ngang để xem đầy đủ" tabIndex={0} className="fv-table-scroll overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-cms-divider text-[12px] font-semibold text-cms-muted">
                  <th className="px-4 py-3">Tên nguyên liệu</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Phân nhóm</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cms-divider">
                {ingredients.map((ing) => (
                  <tr
                    key={ing.id}
                    data-testid={`admin-ing-row-${ing.slug}`}
                    className="transition hover:bg-cms-subtle/70"
                  >
                    <td className="px-4 py-3 font-semibold text-cms-ink">
                      {ing.name_vi}
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-cms-muted">
                      {ing.slug}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-cms-body-strong">
                      {CATEGORY_LABELS[ing.category]}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${ing.is_active
                          ? 'bg-cms-ink text-cms-surface'
                          : 'bg-cms-accent-soft text-cms-danger'
                          }`}
                      >
                        {ing.is_active ? 'Hoạt động' : 'Tạm ngưng'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          data-testid={`admin-open-map-tag-${ing.slug}`}
                          onClick={() => openMapTagModal(ing)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-cms-input-border bg-cms-input px-3 py-1 text-[12px] font-semibold text-cms-ink hover:border-cms-ink sm:min-h-[34px]"
                          disabled={pending.has('write')}
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Gán dinh dưỡng</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`admin-toggle-ing-${ing.slug}`}
                          onClick={() => handleRequestToggleActive(ing)}
                          className="min-h-[44px] rounded-chip bg-cms-chip px-3 py-1 text-[12px] font-semibold text-cms-body-strong hover:bg-cms-chip-hover sm:min-h-[34px]"
                          disabled={pending.has('write')}
                        >
                          {ing.is_active ? 'Ngưng dùng' : 'Kích hoạt'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPaginationBar
          total={total}
          limit={INGREDIENTS_PAGE_SIZE}
          offset={pageOffset}
          disabled={pending.has('write') || isLoading}
          onPageChange={(nextOffset) => {
            setPageOffset(nextOffset);
            void reloadData(searchQ, categoryFilter, nextOffset);
          }}
          testIdPrefix="admin-ingredients-pagination"
        />
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeactivateIng)}
        title="Ngưng sử dụng nguyên liệu này?"
        description={
          pendingDeactivateIng ? (
            <p>
              Nguyên liệu{' '}
              <strong className="font-semibold text-ink">
                {pendingDeactivateIng.name_vi}
              </strong>{' '}
              sẽ tạm ngừng xuất hiện trong gợi ý tìm kiếm và không thể gán thêm
              vào công thức hay nhãn AI mới cho tới khi được kích hoạt lại.
            </p>
          ) : null
        }
        confirmLabel="Xác nhận ngưng dùng"
        cancelLabel="Giữ trạng thái hoạt động"
        confirmVariant="danger"
        isLoading={pending.has('write')}
        testId="admin-deactivate-ing-dialog"
        confirmTestId="admin-confirm-deactivate-ing-btn"
        cancelTestId="admin-cancel-deactivate-ing-btn"
        onConfirm={() => {
          const target = pendingDeactivateIng;
          setPendingDeactivateIng(null);
          if (target) void handleToggleActive(target);
        }}
        onCancel={() => setPendingDeactivateIng(null)}
      />

      {createModalNode &&
        (typeof document !== 'undefined' && document.body
          ? createPortal(createModalNode, document.body)
          : createModalNode)}

      {mapTagModalNode &&
        (typeof document !== 'undefined' && document.body
          ? createPortal(mapTagModalNode, document.body)
          : mapTagModalNode)}
      <ConfirmDialogHost />
    </div>
  );
};
