import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useUnsavedChanges } from '../../shared/utils/useUnsavedChanges';
import { ConfirmDialog, ConfirmDialogHost } from '../../shared/ui';
import { useRequestScope } from '../../shared/utils/useRequestScope';
import { ActionToast } from '../../shared/ui/ActionToast';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { ApiClientError } from '../../shared/api/client';
import {
  createAdminRecipe,
  getAdminRecipe,
  listAdminIngredients,
  listAdminRecipes,
  patchAdminRecipe,
  setAdminRecipeStatus,
} from '../../shared/api/adminApi';
import {
  AdminRecipeView,
  CuisineCode,
  Ingredient,
  RecipeCreate,
  RecipeIngredientInput,
  RecipePatch,
  RecipeStatus,
  RecipeStepInput,
} from '../../shared/api/types';
import {
  AdminHeaderStatus,
  AdminLoadErrorBar,
  AdminPaginationBar,
} from './AdminCmsPrimitives';
import {
  AdminRecipeEditorDrawer,
  DraftIngRow,
  DraftStepRow,
  slugifyVi,
} from './AdminRecipeEditorDrawer';
import { AdminRecipesTable } from './AdminRecipesTable';

const RECIPES_PAGE_SIZE = 50;

export interface AdminRecipesSectionProps {
  onMutated?: () => void;
}

const STATUS_LABELS: Record<RecipeStatus, string> = {
  draft: 'Bản nháp',
  published: 'Đã xuất bản',
  archived: 'Lưu trữ',
};

export const AdminRecipesSection: React.FC<AdminRecipesSectionProps> = ({
  onMutated,
}) => {
  const { start, pending, cancel } = useRequestScope();
  const [loadError, setLoadError] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | RecipeStatus>('all');
  const [pageOffset, setPageOffset] = useState(0);
  const [totalRecipes, setTotalRecipes] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [allRecipes, setAllRecipes] = useState<AdminRecipeView[]>([]);
  const [allIngredients, setAllIngredients] = useState<Ingredient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error';
    code?: string;
    text: string;
  } | null>(null);
  const [pendingArchiveRecipe, setPendingArchiveRecipe] =
    useState<AdminRecipeView | null>(null);

  const [editingRecipeId, setEditingRecipeId] = useState<string | 'new' | null>(
    null
  );
  const [nameVi, setNameVi] = useState('');
  const [slug, setSlug] = useState('');
  const [cuisineCode, setCuisineCode] = useState<CuisineCode>('VN');
  const [prepMinutes, setPrepMinutes] = useState<number>(10);
  const [cookMinutes, setCookMinutes] = useState<number>(15);
  const [description, setDescription] = useState('');
  const [coverImagePath, setCoverImagePath] = useState('');
  const [ingRows, setIngRows] = useState<DraftIngRow[]>([]);
  const [stepRows, setStepRows] = useState<DraftStepRow[]>([]);
  const [isSavingForm, setIsSavingForm] = useState(false);

  const { requestDiscard } = useUnsavedChanges(editingRecipeId, JSON.stringify([nameVi, slug, cuisineCode, prepMinutes, cookMinutes, description, coverImagePath, ingRows, stepRows]), pending.has('write'));
  const dialogRef = useManagedDialog(editingRecipeId !== null, () => {
    if (!isSavingForm) requestDiscard(() => setEditingRecipeId(null));
  });

  const activeIngredients = useMemo(
    () => allIngredients.filter((item) => item.is_active),
    [allIngredients]
  );

  const reloadAll = useCallback(
    async (
      nextStatus: 'all' | RecipeStatus = statusFilter,
      nextOffset: number = pageOffset
    ) => {
      const request = start('read', true);
      if (!request) return;
      setLoadError(false);
      setBanner((prev) => (prev?.tone === 'error' ? null : prev));
      setIsLoading(true);
      try {
        const [recRes, ingRes] = await Promise.all([
          listAdminRecipes(
            nextStatus === 'all' ? null : nextStatus,
            RECIPES_PAGE_SIZE,
            nextOffset,
            request.signal
          ),
          listAdminIngredients(undefined, null, 200, 0, request.signal),
        ]);
        if (!request.isCurrent()) return;
        setAllRecipes(recRes.items);
        setTotalRecipes(recRes.total);
        setAllIngredients(ingRes.items);
      } catch (err: unknown) {
        if (!request.isCurrent()) return;
        setLoadError(true);
        setBanner({
          tone: 'error',
          code: err instanceof ApiClientError ? err.code : undefined,
          text:
            err instanceof Error
              ? err.message
              : 'Không thể tải danh sách công thức quản trị.',
        });
      } finally {
        if (request.isCurrent()) {
          setIsLoading(false);
        }

        request.finish();
      }
    },
    [start, statusFilter, pageOffset]
  );

  useEffect(() => {
    void reloadAll(statusFilter, pageOffset);
  }, [reloadAll, statusFilter, pageOffset]);

  const counts = useMemo(() => {
    return {
      all: statusFilter === 'all' ? totalRecipes : allRecipes.length,
      published: allRecipes.filter((r) => r.status === 'published').length,
      draft: allRecipes.filter((r) => r.status === 'draft').length,
      archived: allRecipes.filter((r) => r.status === 'archived').length,
    };
  }, [allRecipes, statusFilter, totalRecipes]);

  const filteredRecipes = useMemo(() => {
    const normQ = searchQuery.trim().toLowerCase();
    return allRecipes.filter((rec) => {
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (!normQ) return true;
      return (
        rec.name_vi.toLowerCase().includes(normQ) ||
        rec.slug.toLowerCase().includes(normQ)
      );
    });
  }, [allRecipes, statusFilter, searchQuery]);

  const handleStartCreate = () => {
    requestDiscard(() => {
      cancel('edit');
      const firstIngId = activeIngredients[0]?.id ?? '';
      setEditingRecipeId('new');
      setNameVi('');
      setSlug('');
      setCuisineCode('VN');
      setPrepMinutes(10);
      setCookMinutes(15);
      setDescription('');
      setCoverImagePath('');
      setIngRows(
        firstIngId
          ? [
            {
              ingredient_id: firstIngId,
              is_required: true,
              role: 'core',
              dish_role: 'main',
              weight: 4,
              grams: '150',
              display_quantity: '150g',
            },
          ]
          : []
      );
      setStepRows([{ instruction: '', estimated_minutes: '10' }]);
      setBanner(null);
    });
  };

  const handleStartEdit = (recipeId: string) => {
    requestDiscard(() => {
      void (async () => {
        const request = start('edit', true);
        if (!request) return;
        setBanner(null);
        try {
          const detail = await getAdminRecipe(recipeId, request.signal);
          if (!request.isCurrent()) return;
          setEditingRecipeId(detail.id);
          setNameVi(detail.name_vi);
          setSlug(detail.slug);
          setCuisineCode(detail.cuisine_code);
          setPrepMinutes(detail.prep_minutes);
          setCookMinutes(detail.cook_minutes);
          setDescription(detail.description ?? '');
          setCoverImagePath(detail.cover_image_url ?? '');
          setIngRows(
            detail.ingredients.map((it) => ({
              ingredient_id: it.ingredient_id,
              is_required: it.is_required,
          role: it.is_required ? 'core' : 'optional',
          dish_role: it.category === 'pantry' ? 'sub' : 'main',
          weight: it.is_required ? 4 : 0,
          grams: typeof it.grams === 'number' ? String(it.grams) : '',
          display_quantity: it.display_quantity ?? '',
        }))
      );
      setStepRows(
        detail.steps.map((st) => ({
          instruction: st.instruction,
          estimated_minutes:
            st.estimated_minutes !== null ? String(st.estimated_minutes) : '',
        }))
      );
        } catch (err: unknown) {
          if (!request.isCurrent()) return;
          setBanner({
            tone: 'error',
            code: err instanceof ApiClientError ? err.code : undefined,
            text:
              err instanceof Error
                ? err.message
                : 'Không thể tải chi tiết công thức để chỉnh sửa.',
          });
        } finally { request.finish(); }
      })();
    });
  };

  const totalDeclaredMinutes =
    Math.max(0, prepMinutes) + Math.max(0, cookMinutes);
  const totalStepMinutes = stepRows.reduce((sum, st) => {
    const parsed = Number(st.estimated_minutes);
    return Number.isFinite(parsed) && parsed > 0 ? sum + parsed : sum;
  }, 0);
  const hasBr05Warning = totalStepMinutes > totalDeclaredMinutes;

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    const request = start('write', false);
    if (!request) return;
    setIsSavingForm(true);
    setBanner(null);
    try {
      const mappedIngredients: RecipeIngredientInput[] = ingRows
        .filter((row) => row.ingredient_id)
        .map((row, idx) => {
          const isReq = row.is_required;
          const gramsVal = Number(row.grams);
          return {
            ingredient_id: row.ingredient_id,
            is_required: isReq,
            role: isReq
              ? row.role === 'optional'
                ? 'core'
                : row.role
              : 'optional',
            dish_role: row.dish_role,
            weight: isReq ? Math.max(1, Number(row.weight) || 2) : 0,
            grams: Number.isFinite(gramsVal) && gramsVal > 0 ? gramsVal : null,
            display_quantity: row.display_quantity.trim() || null,
            sort_order: idx,
          };
        });

      const mappedSteps: RecipeStepInput[] = stepRows
        .filter((st) => st.instruction.trim().length > 0)
        .map((st, idx) => {
          const est = Number(st.estimated_minutes);
          return {
            step_no: idx + 1,
            instruction: st.instruction.trim(),
            estimated_minutes:
              st.estimated_minutes.trim() !== '' &&
                Number.isFinite(est) &&
                est >= 0
                ? Math.round(est)
                : null,
          };
        });

      const finalSlug = slug.trim() || slugifyVi(nameVi);

      if (editingRecipeId === 'new') {
        const createBody: RecipeCreate = {
          slug: finalSlug,
          name_vi: nameVi.trim(),
          description: description.trim() || null,
          cuisine_code: cuisineCode,
          prep_minutes: Math.max(0, Math.round(prepMinutes)),
          cook_minutes: Math.max(0, Math.round(cookMinutes)),
          cover_image_path: coverImagePath.trim() || null,
          ingredients: mappedIngredients,
          steps: mappedSteps,
        };
        const created = await createAdminRecipe(createBody, request.signal);
        if (!request.isCurrent()) return;
        setBanner({
          tone: 'success',
          text: `Đã tạo công thức nháp "${created.name_vi}" thành công.`,
        });
      } else if (editingRecipeId) {
        const patchBody: RecipePatch = {
          slug: finalSlug,
          name_vi: nameVi.trim(),
          description: description.trim() || null,
          cuisine_code: cuisineCode,
          prep_minutes: Math.max(0, Math.round(prepMinutes)),
          cook_minutes: Math.max(0, Math.round(cookMinutes)),
          cover_image_path: coverImagePath.trim() || null,
          ingredients: mappedIngredients,
          steps: mappedSteps,
        };
        const updated = await patchAdminRecipe(editingRecipeId, patchBody, request.signal);
        if (!request.isCurrent()) return;
        setBanner({
          tone: 'success',
          text: `Đã lưu cập nhật công thức "${updated.name_vi}".`,
        });
      }

      const wasNew = editingRecipeId === 'new';
      setEditingRecipeId(null);
      if (wasNew) {
        setStatusFilter('all');
        setPageOffset(0);
        await reloadAll('all', 0);
      } else {
        await reloadAll();
      }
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
            : 'Không thể lưu công thức. Vui lòng kiểm tra lại dữ liệu.',
      });
    } finally {
      if (request.isCurrent()) {
        setIsSavingForm(false);

      }

      request.finish();
    }
  };

  const handleStatusTransition = async (
    recipe: AdminRecipeView,
    targetStatus: RecipeStatus
  ) => {
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const updated = await setAdminRecipeStatus(recipe.id, targetStatus, request.signal);
      if (!request.isCurrent()) return;
      setBanner({
        tone: 'success',
        text: `Đã chuyển "${updated.name_vi}" sang trạng thái ${STATUS_LABELS[updated.status]}.`,
      });
      await reloadAll();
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
            : 'Chưa thể chuyển trạng thái công thức.',
      });
    } finally { request.finish(); }
  };

  const handleRequestStatusTransition = (
    recipe: AdminRecipeView,
    targetStatus: RecipeStatus
  ) => {
    if (targetStatus === 'archived' && recipe.status === 'published') {
      setPendingArchiveRecipe(recipe);
      return;
    }
    void handleStatusTransition(recipe, targetStatus);
  };

  return (
    <div data-testid="admin-recipes-section" className="space-y-6">
      <ActionToast message={banner?.tone === 'success' ? banner.text : null} />

      {/* ĐẦU TRANG PHÂN HỆ */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold tracking-tight text-cms-ink">
              Quản lý Công thức nấu ăn
            </h1>
            <AdminHeaderStatus
              isWriting={pending.has('write')}
              isLoading={isLoading}
            />
          </div>
          <p className="mt-1 text-[13.5px] text-cms-body">
            Biên tập định lượng, bước chế biến và kiểm duyệt trạng thái xuất bản
            công thức.
          </p>
        </div>

        <button
          type="button"
          data-testid="admin-new-recipe-btn"
          onClick={handleStartCreate}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm bg-cms-primary px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover sm:min-h-[40px]"
          disabled={pending.has('write')}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tạo công thức nháp</span>
        </button>
      </div>

      {loadError && (
        <AdminLoadErrorBar
          hasStaleData={allRecipes.length > 0}
          disabled={pending.has('write') || isLoading}
          onRetry={() => void reloadAll()}
        />
      )}

      {/* DẢI CHỈ SỐ THỐNG KÊ NHANH TRÊN 1 HÀNG */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Tổng công thức', val: counts.all },
          { label: 'Đã xuất bản', val: counts.published },
          { label: 'Bản nháp', val: counts.draft },
          { label: 'Lưu trữ', val: counts.archived },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-control border border-cms-divider-strong bg-cms-surface px-4 py-3 tabular-nums"
          >
            <span className="block text-[12px] font-medium text-cms-muted">
              {stat.label}
            </span>
            <strong className="mt-0.5 block text-[22px] font-bold text-cms-ink">
              {isLoading ? '—' : stat.val}
            </strong>
          </div>
        ))}
      </div>

      {banner?.tone === 'error' && !editingRecipeId && (
        <div
          role="alert"
          data-testid="admin-recipes-banner"
          data-error-code={banner.code ?? ''}
          className="rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13.5px] text-cms-danger"
        >
          {banner.code && (
            <strong className="mr-2 font-bold">[{banner.code}]</strong>
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* KHUNG BẢNG DỮ LIỆU CHUẨN CMS */}
      <div className="overflow-hidden rounded-panel border border-cms-border bg-cms-surface">
        {/* Thanh công cụ đầu bảng */}
        <div className="flex flex-col gap-3 border-b border-cms-divider bg-cms-subtle px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'all',
                  label:
                    isLoading || statusFilter !== 'all'
                      ? 'Tất cả'
                      : `Tất cả (${totalRecipes})`,
                },
                {
                  id: 'published',
                  label:
                    isLoading || statusFilter === 'archived' || statusFilter === 'draft'
                      ? 'Đã xuất bản'
                      : `Đã xuất bản (${counts.published})`,
                },
                {
                  id: 'draft',
                  label:
                    isLoading || statusFilter === 'archived' || statusFilter === 'published'
                      ? 'Bản nháp'
                      : `Bản nháp (${counts.draft})`,
                },
                {
                  id: 'archived',
                  label:
                    isLoading || statusFilter === 'draft' || statusFilter === 'published'
                      ? 'Lưu trữ'
                      : `Lưu trữ (${counts.archived})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`admin-recipe-filter-${f.id}`}
                onClick={() => {
                  setStatusFilter(f.id);
                  setPageOffset(0);
                }}
                className={`min-h-[44px] rounded-chip px-3 py-1 text-[12.5px] font-semibold tabular-nums transition sm:min-h-[34px] ${statusFilter === f.id
                  ? 'bg-cms-ink text-cms-surface'
                  : 'text-cms-body hover:bg-cms-chip hover:text-cms-ink'
                  }`}
                disabled={pending.has('write')}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="fv-search-control flex min-h-[44px] items-center gap-2 rounded-chip border border-cms-input-border bg-cms-input px-3 sm:min-h-[36px] sm:w-64">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-cms-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Tìm công thức trong quản trị"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên món hoặc slug..."
              className="fv-search-input min-h-[44px] w-full border-0 bg-transparent p-0 text-[13px] text-cms-ink placeholder:text-cms-muted focus:outline-none sm:min-h-[36px]"
              disabled={pending.has('write')}
            />
          </div>
        </div>

        {loadError && allRecipes.length === 0 ? null : isLoading && allRecipes.length === 0 ? (
          <div className="p-6">
            <div className="h-32 animate-pulse rounded-control-sm bg-cms-chip" />
          </div>
        ) : filteredRecipes.length === 0 ? (
          <div className="py-12 text-center text-[13.5px] text-cms-muted">
            Không có công thức nào khớp điều kiện lọc hiện tại.
          </div>
        ) : (
          <AdminRecipesTable
            recipes={filteredRecipes}
            isWritePending={pending.has('write')}
            onEdit={handleStartEdit}
            onStatusTransition={handleRequestStatusTransition}
          />
        )}

        <AdminPaginationBar
          total={totalRecipes}
          limit={RECIPES_PAGE_SIZE}
          offset={pageOffset}
          disabled={pending.has('write') || isLoading}
          onPageChange={setPageOffset}
          testIdPrefix="admin-recipes-pagination"
        />
      </div>

      <ConfirmDialog
        open={Boolean(pendingArchiveRecipe)}
        title="Lưu trữ công thức đang xuất bản?"
        description={
          pendingArchiveRecipe ? (
            <p>
              Công thức{' '}
              <strong className="font-semibold text-ink">
                {pendingArchiveRecipe.name_vi}
              </strong>{' '}
              sẽ bị ẩn khỏi Danh mục công thức và kết quả Gợi ý nấu ăn cho tới
              khi được xuất bản lại.
            </p>
          ) : null
        }
        confirmLabel="Xác nhận lưu trữ"
        cancelLabel="Giữ trạng thái xuất bản"
        confirmVariant="danger"
        isLoading={pending.has('write')}
        testId="admin-archive-recipe-dialog"
        confirmTestId="admin-confirm-archive-recipe-btn"
        cancelTestId="admin-cancel-archive-recipe-btn"
        onConfirm={() => {
          const target = pendingArchiveRecipe;
          setPendingArchiveRecipe(null);
          if (target) void handleStatusTransition(target, 'archived');
        }}
        onCancel={() => setPendingArchiveRecipe(null)}
      />

      <AdminRecipeEditorDrawer
        dialogRef={dialogRef}
        editingRecipeId={editingRecipeId}
        banner={banner}
        isWritePending={pending.has('write')}
        isSavingForm={isSavingForm}
        nameVi={nameVi}
        slug={slug}
        cuisineCode={cuisineCode}
        prepMinutes={prepMinutes}
        cookMinutes={cookMinutes}
        description={description}
        coverImagePath={coverImagePath}
        ingRows={ingRows}
        stepRows={stepRows}
        activeIngredients={activeIngredients}
        totalDeclaredMinutes={totalDeclaredMinutes}
        totalStepMinutes={totalStepMinutes}
        hasBr05Warning={hasBr05Warning}
        onNameViChange={setNameVi}
        onSlugChange={setSlug}
        onCuisineCodeChange={setCuisineCode}
        onPrepMinutesChange={setPrepMinutes}
        onCookMinutesChange={setCookMinutes}
        onDescriptionChange={setDescription}
        onCoverImagePathChange={setCoverImagePath}
        onIngRowsChange={setIngRows}
        onStepRowsChange={setStepRows}
        onRequestClose={() => requestDiscard(() => setEditingRecipeId(null))}
        onSubmit={handleSaveRecipe}
      />
      <ConfirmDialogHost />
    </div>
  );
};
