import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Trash2,
  X,
} from 'lucide-react';
import {
  CuisineCode,
  DishRole,
  Ingredient,
  IngredientRole,
} from '../../shared/api/types';

export interface DraftIngRow {
  ingredient_id: string;
  is_required: boolean;
  role: IngredientRole;
  dish_role: DishRole;
  weight: number;
  grams: string;
  display_quantity: string;
}

export interface DraftStepRow {
  instruction: string;
  estimated_minutes: string;
}

export function slugifyVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface AdminRecipeEditorDrawerProps {
  dialogRef: React.RefObject<HTMLDivElement>;
  editingRecipeId: string | 'new' | null;
  banner: { tone: 'success' | 'error'; code?: string; text: string } | null;
  isWritePending: boolean;
  isSavingForm: boolean;
  nameVi: string;
  slug: string;
  cuisineCode: CuisineCode;
  prepMinutes: number;
  cookMinutes: number;
  description: string;
  coverImagePath: string;
  ingRows: DraftIngRow[];
  stepRows: DraftStepRow[];
  activeIngredients: Ingredient[];
  totalDeclaredMinutes: number;
  totalStepMinutes: number;
  hasBr05Warning: boolean;
  onNameViChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  onCuisineCodeChange: (value: CuisineCode) => void;
  onPrepMinutesChange: (value: number) => void;
  onCookMinutesChange: (value: number) => void;
  onDescriptionChange: (value: string) => void;
  onCoverImagePathChange: (value: string) => void;
  onIngRowsChange: React.Dispatch<React.SetStateAction<DraftIngRow[]>>;
  onStepRowsChange: React.Dispatch<React.SetStateAction<DraftStepRow[]>>;
  onRequestClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const AdminRecipeEditorDrawer: React.FC<AdminRecipeEditorDrawerProps> = ({
  dialogRef,
  editingRecipeId,
  banner,
  isWritePending,
  isSavingForm,
  nameVi,
  slug,
  cuisineCode,
  prepMinutes,
  cookMinutes,
  description,
  coverImagePath,
  ingRows,
  stepRows,
  activeIngredients,
  totalDeclaredMinutes,
  totalStepMinutes,
  hasBr05Warning,
  onNameViChange,
  onSlugChange,
  onCuisineCodeChange,
  onPrepMinutesChange,
  onCookMinutesChange,
  onDescriptionChange,
  onCoverImagePathChange,
  onIngRowsChange,
  onStepRowsChange,
  onRequestClose,
  onSubmit,
}) => {
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    setPreviewFailed(false);
  }, [coverImagePath]);

  if (!editingRecipeId) return null;

  const trimmedCover = coverImagePath.trim();
  const canPreviewCover =
    trimmedCover.length > 0 &&
    !previewFailed &&
    (trimmedCover.startsWith('https://') ||
      trimmedCover.startsWith('http://') ||
      trimmedCover.startsWith('/'));

  const moveStep = (fromIdx: number, delta: -1 | 1) => {
    const toIdx = fromIdx + delta;
    onStepRowsChange((prev) => {
      if (toIdx < 0 || toIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const drawerNode = (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-editor-drawer-title"
      data-testid="admin-recipe-editor-drawer"
      className="fixed inset-0 z-modal flex justify-end bg-cms-ink/45 backdrop-blur-[1px]"
    >
      <form
        onSubmit={onSubmit}
        data-testid="admin-recipe-editor-form"
        className="flex h-full w-full max-w-2xl flex-col border-l border-cms-input-border bg-cms-panel text-cms-ink shadow-[-16px_0_48px_rgba(24,21,18,0.2)]"
      >
        {/* Đầu ngăn kéo ghim cố định */}
        <div className="flex items-center justify-between border-b border-cms-divider-strong bg-cms-surface px-6 py-4">
          <div>
            <h2
              id="recipe-editor-drawer-title"
              className="text-[18px] font-bold text-cms-ink"
            >
              {editingRecipeId === 'new'
                ? 'Tạo công thức nháp mới'
                : 'Biên tập công thức'}
            </h2>
            <p className="text-[12.5px] text-cms-muted">
              Công thức mới luôn khởi tạo ở trạng thái Bản nháp trước khi kiểm
              duyệt xuất bản.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng trình biên tập"
            onClick={onRequestClose}
            disabled={isWritePending}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cms-input-border bg-cms-panel text-cms-ink hover:bg-cms-ink hover:text-cms-surface sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Thân cuộn nội dung biên tập */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {banner && banner.tone === 'error' && (
            <div
              role="alert"
              className="rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13px] text-cms-danger"
            >
              {banner.code && (
                <strong className="mr-1.5 font-bold">[{banner.code}]</strong>
              )}
              <span>{banner.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-[13px] font-semibold text-cms-ink sm:col-span-2">
              Tên món ăn (Tiếng Việt)
              <input
                type="text"
                required
                data-testid="admin-recipe-name-input"
                value={nameVi}
                onChange={(e) => {
                  const next = e.target.value;
                  onNameViChange(next);
                  if (editingRecipeId === 'new') {
                    onSlugChange(slugifyVi(next));
                  }
                }}
                placeholder="VD: Canh bí đỏ nấu tôm"
                disabled={isWritePending}
                className="mt-1.5 min-h-[40px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3.5 text-[13.5px] font-normal focus:border-cms-primary focus:outline-none"
              />
            </label>

            <label className="block text-[13px] font-semibold text-cms-ink">
              Slug định danh
              <input
                type="text"
                required
                data-testid="admin-recipe-slug-input"
                value={slug}
                onChange={(e) => onSlugChange(e.target.value)}
                placeholder="canh-bi-do-nau-tom"
                disabled={isWritePending}
                className="mt-1.5 min-h-[40px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3.5 text-[13.5px] font-normal focus:border-cms-primary focus:outline-none"
              />
            </label>

            <label className="block text-[13px] font-semibold text-cms-ink">
              Nền ẩm thực
              <select
                data-testid="admin-recipe-cuisine-select"
                value={cuisineCode}
                onChange={(e) =>
                  onCuisineCodeChange(e.target.value as CuisineCode)
                }
                disabled={isWritePending}
                className="mt-1.5 min-h-[40px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal focus:border-cms-primary focus:outline-none"
              >
                <option value="VN">Món Việt (VN)</option>
                <option value="EU">Món Âu (EU)</option>
                <option value="US">Món Mỹ (US)</option>
              </select>
            </label>

            <label className="block text-[13px] font-semibold text-cms-ink">
              Phút sơ chế
              <input
                type="number"
                min={0}
                required
                data-testid="admin-recipe-prep-input"
                value={prepMinutes}
                onChange={(e) => onPrepMinutesChange(Number(e.target.value))}
                disabled={isWritePending}
                className="mt-1.5 min-h-[40px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3.5 text-[13.5px] font-normal tabular-nums focus:border-cms-primary focus:outline-none"
              />
            </label>

            <label className="block text-[13px] font-semibold text-cms-ink">
              Phút nấu (gồm thời gian ướp)
              <input
                type="number"
                min={0}
                required
                data-testid="admin-recipe-cook-input"
                value={cookMinutes}
                onChange={(e) => onCookMinutesChange(Number(e.target.value))}
                disabled={isWritePending}
                className="mt-1.5 min-h-[40px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3.5 text-[13.5px] font-normal tabular-nums focus:border-cms-primary focus:outline-none"
              />
            </label>

            <label className="block text-[13px] font-semibold text-cms-ink sm:col-span-2">
              Mô tả ngắn
              <input
                type="text"
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Giới thiệu hương vị đặc trưng của món ăn..."
                disabled={isWritePending}
                className="mt-1.5 min-h-[44px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3.5 text-[13.5px] font-normal focus:border-cms-primary focus:outline-none sm:min-h-[40px]"
              />
            </label>

            <div className="space-y-2 sm:col-span-2">
              <label className="block text-[13px] font-semibold text-cms-ink">
                Ảnh bìa công thức (URL hoặc đường dẫn tệp)
                <input
                  type="text"
                  data-testid="admin-recipe-cover-input"
                  value={coverImagePath}
                  onChange={(e) => onCoverImagePathChange(e.target.value)}
                  placeholder="/media/recipes/canh-bi-do.jpg hoặc https://..."
                  disabled={isWritePending}
                  className="mt-1.5 min-h-[44px] w-full rounded-control-sm border border-cms-input-border bg-cms-input px-3.5 text-[13.5px] font-normal focus:border-cms-primary focus:outline-none sm:min-h-[40px]"
                />
              </label>

              {trimmedCover && (
                <div className="flex items-center gap-3 rounded-control-sm border border-cms-divider bg-cms-surface p-2.5">
                  {canPreviewCover ? (
                    <img
                      src={trimmedCover}
                      alt={nameVi ? `Xem trước ảnh bìa ${nameVi}` : 'Xem trước ảnh bìa'}
                      onError={() => setPreviewFailed(true)}
                      className="h-16 w-[86px] shrink-0 rounded-chip object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-[86px] shrink-0 items-center justify-center rounded-chip bg-cms-chip text-cms-muted">
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 text-[12px] text-cms-muted">
                    <p className="font-semibold text-cms-ink">
                      {canPreviewCover
                        ? 'Xem trước ảnh bìa (tỉ lệ 4:3)'
                        : 'Chưa thể tải bản xem trước ảnh'}
                    </p>
                    <p className="truncate">{trimmedCover}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* NGUYÊN LIỆU ĐỊNH LƯỢNG */}
          <div className="space-y-3 border-t border-cms-divider pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-cms-ink">
                Nguyên liệu định lượng ({ingRows.length})
              </h3>
              <button
                type="button"
                data-testid="admin-add-ing-row-btn"
                disabled={isWritePending}
                onClick={() => {
                  const unused = activeIngredients.find(
                    (it) => !ingRows.some((r) => r.ingredient_id === it.id)
                  );
                  if (!unused) return;
                  onIngRowsChange((prev) => [
                    ...prev,
                    {
                      ingredient_id: unused.id,
                      is_required: true,
                      role: 'secondary',
                      dish_role: unused.category === 'pantry' ? 'sub' : 'main',
                      weight: 2,
                      grams: '100',
                      display_quantity: '100g',
                    },
                  ]);
                }}
                className="inline-flex min-h-[44px] items-center rounded-chip px-2.5 text-[12.5px] font-semibold text-cms-primary hover:bg-cms-chip hover:underline sm:min-h-[34px]"
              >
                + Thêm nguyên liệu
              </button>
            </div>

            <div className="space-y-2.5">
              {ingRows.map((row, idx) => (
                <div
                  key={`${row.ingredient_id}-${idx}`}
                  className="grid grid-cols-1 gap-2 rounded-control-sm border border-cms-divider bg-cms-surface p-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <select
                    aria-label={`Nguyên liệu dòng ${idx + 1}`}
                    value={row.ingredient_id}
                    disabled={isWritePending}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      onIngRowsChange((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, ingredient_id: nextId } : r
                        )
                      );
                    }}
                    className="min-h-[44px] rounded-chip border border-cms-input-border bg-cms-input px-2.5 text-[13px] sm:col-span-4 sm:min-h-[36px]"
                  >
                    {activeIngredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name_vi}
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex min-h-[44px] items-center gap-1.5 text-[12.5px] sm:col-span-2 sm:min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={row.is_required}
                      disabled={isWritePending}
                      onChange={(e) => {
                        const req = e.target.checked;
                        onIngRowsChange((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? {
                                  ...r,
                                  is_required: req,
                                  role: req ? 'core' : 'optional',
                                  weight: req ? 4 : 0,
                                }
                              : r
                          )
                        );
                      }}
                      className="h-4 w-4 accent-cms-primary"
                    />
                    <span>Bắt buộc</span>
                  </label>

                  <input
                    type="number"
                    min={1}
                    placeholder="Gram"
                    value={row.grams}
                    disabled={isWritePending}
                    onChange={(e) =>
                      onIngRowsChange((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, grams: e.target.value } : r
                        )
                      )
                    }
                    className="min-h-[44px] rounded-chip border border-cms-input-border bg-cms-input px-2.5 text-[13px] tabular-nums sm:col-span-2 sm:min-h-[36px]"
                  />

                  <input
                    type="text"
                    placeholder="VD: 2 quả"
                    value={row.display_quantity}
                    disabled={isWritePending}
                    onChange={(e) =>
                      onIngRowsChange((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, display_quantity: e.target.value }
                            : r
                        )
                      )
                    }
                    className="min-h-[44px] rounded-chip border border-cms-input-border bg-cms-input px-2.5 text-[13px] sm:col-span-3 sm:min-h-[36px]"
                  />

                  <button
                    type="button"
                    aria-label={`Xóa dòng nguyên liệu ${idx + 1}`}
                    disabled={isWritePending}
                    onClick={() =>
                      onIngRowsChange((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-muted hover:bg-cms-chip hover:text-cms-danger sm:col-span-1 sm:h-8 sm:w-8"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* CÁC BƯỚC CHẾ BIẾN + CẢNH BÁO THỜI LƯỢNG */}
          <div className="space-y-3 border-t border-cms-divider pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-cms-ink">
                Các bước chế biến ({stepRows.length})
              </h3>
              <button
                type="button"
                data-testid="admin-add-step-row-btn"
                disabled={isWritePending}
                onClick={() =>
                  onStepRowsChange((prev) => [
                    ...prev,
                    { instruction: '', estimated_minutes: '5' },
                  ])
                }
                className="inline-flex min-h-[44px] items-center rounded-chip px-2.5 text-[12.5px] font-semibold text-cms-primary hover:bg-cms-chip hover:underline sm:min-h-[34px]"
              >
                + Thêm bước nấu
              </button>
            </div>

            {hasBr05Warning && (
              <p
                data-testid="admin-br05-step-warning"
                className="flex items-start gap-2 rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-3.5 py-2.5 text-[12.5px] font-medium leading-relaxed text-cms-danger"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Lưu ý thời lượng: Tổng thời gian ước tính của các bước (
                  {totalStepMinutes} phút) đang vượt tổng thời gian sơ chế + nấu
                  ({totalDeclaredMinutes} phút). Hãy cộng cả thời gian ướp vào
                  mục Phút nấu để khớp thực tế.
                </span>
              </p>
            )}

            <div className="space-y-2.5">
              {stepRows.map((step, idx) => (
                <div
                  key={`step-${idx}`}
                  className="space-y-2 rounded-control-sm border border-cms-divider bg-cms-surface p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12.5px] font-bold text-cms-primary tabular-nums">
                      Bước {idx + 1}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1.5 text-[12px] text-cms-muted">
                        <span>Ước tính</span>
                        <input
                          type="number"
                          min={0}
                          data-testid={`admin-step-minutes-${idx}`}
                          aria-label={`Thời lượng ước tính bước ${idx + 1} (phút)`}
                          placeholder="Phút"
                          value={step.estimated_minutes}
                          disabled={isWritePending}
                          onChange={(e) =>
                            onStepRowsChange((prev) =>
                              prev.map((st, i) =>
                                i === idx
                                  ? { ...st, estimated_minutes: e.target.value }
                                  : st
                              )
                            )
                          }
                          className="min-h-[44px] w-20 rounded-chip border border-cms-input-border bg-cms-input px-2.5 text-[13px] text-cms-ink tabular-nums sm:min-h-[34px]"
                        />
                        <span>phút</span>
                      </label>

                      <button
                        type="button"
                        aria-label={`Đưa bước ${idx + 1} lên trên`}
                        data-testid={`admin-move-step-up-${idx}`}
                        disabled={isWritePending || idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cms-divider bg-cms-input text-cms-ink hover:border-cms-ink disabled:opacity-35 sm:h-8 sm:w-8"
                      >
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Đưa bước ${idx + 1} xuống dưới`}
                        data-testid={`admin-move-step-down-${idx}`}
                        disabled={isWritePending || idx === stepRows.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cms-divider bg-cms-input text-cms-ink hover:border-cms-ink disabled:opacity-35 sm:h-8 sm:w-8"
                      >
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Xóa bước ${idx + 1}`}
                        data-testid={`admin-remove-step-${idx}`}
                        disabled={isWritePending}
                        onClick={() =>
                          onStepRowsChange((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-muted hover:bg-cms-chip hover:text-cms-danger sm:h-8 sm:w-8"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    data-testid={`admin-step-instruction-${idx}`}
                    aria-label={`Hướng dẫn bước ${idx + 1}`}
                    placeholder="Nhập hướng dẫn chế biến chi tiết cho bước này..."
                    value={step.instruction}
                    disabled={isWritePending}
                    onChange={(e) =>
                      onStepRowsChange((prev) =>
                        prev.map((st, i) =>
                          i === idx
                            ? { ...st, instruction: e.target.value }
                            : st
                        )
                      )
                    }
                    className="w-full rounded-chip border border-cms-input-border bg-cms-input px-3 py-2 text-[13px] leading-relaxed text-cms-ink focus:border-cms-primary focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chân ngăn kéo ghim cố định */}
        <div className="fv-safe-bottom flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-cms-divider-strong bg-cms-surface px-4 py-4 sm:px-6">
          <div className="min-h-[20px]">
            {isWritePending && (
              <span role="status" className="text-[12.5px] font-medium text-cms-muted">
                Đang lưu thay đổi…
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onRequestClose}
              disabled={isWritePending}
              className="min-h-[44px] rounded-control-sm border border-cms-control-border px-4 py-1.5 text-[13px] font-semibold text-cms-ink hover:border-cms-ink sm:min-h-[40px]"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isWritePending || isSavingForm}
              data-testid="admin-save-recipe-btn"
              className="min-h-[44px] rounded-control-sm bg-cms-primary px-5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-cms-primary-hover disabled:opacity-60 sm:min-h-[40px]"
            >
              {isSavingForm ? 'Đang lưu...' : 'Lưu công thức'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(drawerNode, document.body);
  }
  return drawerNode;
};
