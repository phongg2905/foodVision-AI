import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useUnsavedChanges } from '../../shared/utils/useUnsavedChanges';
import { ConfirmDialog, ConfirmDialogHost, InlineAlert } from '../../shared/ui';
import { useRequestScope } from '../../shared/utils/useRequestScope';
import { ActionToast } from '../../shared/ui/ActionToast';
import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X } from 'lucide-react';
import { ApiClientError } from '../../shared/api/client';
import {
  createAdminNutritionTag,
  listAdminNutritionTags,
  patchAdminNutritionTag,
} from '../../shared/api/adminApi';
import { NutritionTag } from '../../shared/api/types';
import { AdminHeaderStatus, AdminLoadErrorBar } from './AdminCmsPrimitives';

export interface AdminNutritionTagsSectionProps {
  onMutated?: () => void;
}

export const AdminNutritionTagsSection: React.FC<
  AdminNutritionTagsSectionProps
> = ({ onMutated }) => {
  const { start, pending } = useRequestScope();
  const [loadError, setLoadError] = useState(false);
  const [tags, setTags] = useState<NutritionTag[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error';
    code?: string;
    text: string;
  } | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [code, setCode] = useState('');
  const [nameVi, setNameVi] = useState('');
  const [description, setDescription] = useState('');
  const [pendingHideTag, setPendingHideTag] = useState<NutritionTag | null>(
    null
  );

  const { requestDiscard } = useUnsavedChanges(isCreateOpen ? 'create' : null, JSON.stringify([code, nameVi, description]), pending.has('write'));
  const dialogRef = useManagedDialog(isCreateOpen, () => requestDiscard(() => setIsCreateOpen(false)));

  const reloadTags = useCallback(async () => {
    const request = start('read', true);
    if (!request) return;
    setLoadError(false);
    setBanner((prev) => prev?.tone === 'error' ? null : prev);
    setIsLoading(true);
    try {
      const res = await listAdminNutritionTags(request.signal);
      if (!request.isCurrent()) return;
      setTags(res);
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setLoadError(true);
      setBanner({
        tone: 'error',
        code: err instanceof ApiClientError ? err.code : undefined,
        text:
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách nhãn dinh dưỡng.',
      });
    } finally {
      if (request.isCurrent()) {
        setIsLoading(false);

      }

      request.finish();
    }
  }, [start]);

  useEffect(() => {
    void reloadTags();
  }, [reloadTags]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const created = await createAdminNutritionTag({
        code: code.trim().toUpperCase(),
        name_vi: nameVi.trim(),
        description: description.trim(),
        is_active: true,
      }, request.signal);
      if (!request.isCurrent()) return;
      setCode('');
      setNameVi('');
      setDescription('');
      setIsCreateOpen(false);
      setBanner({
        tone: 'success',
        text: `Đã tạo nhãn dinh dưỡng "${created.name_vi}" (${created.code}).`,
      });
      await reloadTags();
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
            : 'Không thể tạo nhãn dinh dưỡng mới.',
      });
    } finally { request.finish(); }
  };

  const handleToggleActive = async (tag: NutritionTag) => {
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const nextActive = !(tag.is_active ?? true);
      await patchAdminNutritionTag(tag.id, { is_active: nextActive }, request.signal);
      if (!request.isCurrent()) return;
      await reloadTags();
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
            : 'Không thể cập nhật trạng thái nhãn dinh dưỡng.',
      });
    } finally { request.finish(); }
  };

  const handleRequestToggleActive = (tag: NutritionTag) => {
    const active = tag.is_active ?? true;
    if (active) {
      setPendingHideTag(tag);
      return;
    }
    void handleToggleActive(tag);
  };

  const modalNode = isCreateOpen ? (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-tag-title"
      className="fv-dialog-overlay fixed inset-0 z-modal flex items-center justify-center bg-cms-ink/45 p-4 backdrop-blur-[1px]"
    >
      <form
        onSubmit={handleCreate}
        data-testid="admin-create-nutrition-tag-form"
        className="fv-dialog-panel relative w-full max-w-md space-y-4 rounded-card border border-cms-border-strong bg-cms-panel p-6 text-cms-ink shadow-[0_24px_56px_rgba(24,21,18,0.24)]"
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
          id="create-tag-title"
          className="pr-10 text-[19px] font-bold text-cms-ink"
        >
          Tạo nhãn dinh dưỡng định tính
        </h2>

        {banner?.tone === 'error' && (
          <InlineAlert tone="danger">{banner.text}</InlineAlert>
        )}

        <label className="block text-[13px] font-semibold text-cms-ink">
          Mã định danh (Code)
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="VD: HIGH_FIBER"
            className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
            disabled={pending.has('write')}
          />
        </label>

        <label className="block text-[13px] font-semibold text-cms-ink">
          Tên hiển thị tiếng Việt
          <input
            type="text"
            required
            value={nameVi}
            onChange={(e) => setNameVi(e.target.value)}
            placeholder="VD: Giàu chất xơ"
            className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
            disabled={pending.has('write')}
          />
        </label>

        <label className="block text-[13px] font-semibold text-cms-ink">
          Mô tả tham khảo
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả ý nghĩa dinh dưỡng ở mức nguyên liệu..."
            className="mt-1 w-full rounded-chip border border-cms-input-border bg-cms-input px-3 py-2 text-[13.5px] font-normal"
            disabled={pending.has('write')}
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
              className="min-h-[44px] rounded-chip bg-cms-primary px-5 text-[13px] font-semibold text-white hover:bg-cms-primary-hover sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Tạo nhãn
            </button>
          </div>
        </div>
      </form>
    </div>
  ) : null;

  return (
    <div data-testid="admin-nutrition-tags-section" className="space-y-6">
      <ActionToast message={banner?.tone === 'success' ? banner.text : null} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold tracking-tight text-cms-ink">
              Danh mục Nhãn Dinh dưỡng ({tags.length})
            </h1>
            <AdminHeaderStatus
              isWriting={pending.has('write')}
              isLoading={isLoading}
            />
          </div>
          <p className="mt-1 text-[13.5px] text-cms-body">
            Quản lý từ điển nhãn dinh dưỡng định tính tầng 1 dùng để gán cho
            nguyên liệu kèm dẫn chứng khoa học.
          </p>
        </div>

        <button
          type="button"
          data-testid="admin-open-create-tag-btn"
          onClick={() => {
            setBanner(null);
            setIsCreateOpen(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm bg-cms-primary px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover sm:min-h-[40px]"
          disabled={pending.has('write')}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tạo nhãn dinh dưỡng</span>
        </button>
      </div>

      {loadError && (
        <AdminLoadErrorBar
          hasStaleData={tags.length > 0}
          disabled={pending.has('write') || isLoading}
          onRetry={() => void reloadTags()}
        />
      )}

      {banner?.tone === 'error' && !isCreateOpen && (
        <div
          role="alert"
          className="rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13.5px] text-cms-danger"
        >
          {banner.code && (
            <strong className="mr-2 font-bold">[{banner.code}]</strong>
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-panel border border-cms-border bg-cms-surface">
        {loadError && tags.length === 0 ? null : isLoading && tags.length === 0 ? (
          <div className="p-6">
            <div className="h-28 animate-pulse rounded-control-sm bg-cms-chip" />
          </div>
        ) : (
          <div role="region" aria-label="Bảng dữ liệu — cuộn ngang để xem đầy đủ" tabIndex={0} className="fv-table-scroll overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-cms-divider bg-cms-subtle text-[12px] font-semibold text-cms-muted">
                  <th className="px-4 py-3">Mã định danh</th>
                  <th className="px-4 py-3">Tên tiếng Việt</th>
                  <th className="px-4 py-3">Mô tả tham khảo</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cms-divider">
                {tags.map((tag) => {
                  const active = tag.is_active ?? true;
                  return (
                    <tr
                      key={tag.id}
                      className="transition hover:bg-cms-subtle/70"
                    >
                      <td className="px-4 py-3 font-semibold text-cms-primary">
                        {tag.code}
                      </td>
                      <td className="px-4 py-3 font-semibold text-cms-ink">
                        {tag.name_vi}
                      </td>
                      <td className="max-w-md px-4 py-3 text-[13px] text-cms-body">
                        {tag.description}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${active
                            ? 'bg-cms-ink text-cms-surface'
                            : 'bg-cms-accent-soft text-cms-danger'
                            }`}
                        >
                          {active ? 'Hoạt động' : 'Tạm ẩn'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRequestToggleActive(tag)}
                          className="min-h-[44px] rounded-chip bg-cms-chip px-3 py-1 text-[12px] font-semibold text-cms-body-strong hover:bg-cms-chip-hover sm:min-h-[34px]"
                          disabled={pending.has('write')}
                        >
                          {active ? 'Tạm ẩn' : 'Kích hoạt'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingHideTag)}
        title="Tạm ẩn nhãn dinh dưỡng này?"
        description={
          pendingHideTag ? (
            <p>
              Nhãn{' '}
              <strong className="font-semibold text-ink">
                {pendingHideTag.name_vi} ({pendingHideTag.code})
              </strong>{' '}
              sẽ tạm ẩn trên thẻ dinh dưỡng tầng 1 cho tới khi được kích hoạt
              lại.
            </p>
          ) : null
        }
        confirmLabel="Xác nhận tạm ẩn"
        cancelLabel="Giữ trạng thái hoạt động"
        confirmVariant="danger"
        isLoading={pending.has('write')}
        testId="admin-deactivate-tag-dialog"
        confirmTestId="admin-confirm-deactivate-tag-btn"
        cancelTestId="admin-cancel-deactivate-tag-btn"
        onConfirm={() => {
          const target = pendingHideTag;
          setPendingHideTag(null);
          if (target) void handleToggleActive(target);
        }}
        onCancel={() => setPendingHideTag(null)}
      />

      {modalNode &&
        (typeof document !== 'undefined' && document.body
          ? createPortal(modalNode, document.body)
          : modalNode)}
      <ConfirmDialogHost />
    </div>
  );
};
