import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useUnsavedChanges } from '../../shared/utils/useUnsavedChanges';
import { ConfirmDialog, ConfirmDialogHost, InlineAlert } from '../../shared/ui';
import { useRequestScope } from '../../shared/utils/useRequestScope';
import { ActionToast } from '../../shared/ui/ActionToast';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Plus, X } from 'lucide-react';
import { ApiClientError } from '../../shared/api/client';
import {
  createAdminAILabel,
  listAdminAILabels,
  listAdminAIModels,
  listAdminIngredients,
  patchAdminAILabel,
  registerAdminAIModel,
  setAdminAIModelStatus,
} from '../../shared/api/adminApi';
import { AILabel, AIModel, AIModelStatus, Ingredient } from '../../shared/api/types';
import {
  AdminHeaderStatus,
  AdminLoadErrorBar,
  AdminPaginationBar,
} from './AdminCmsPrimitives';

const LABELS_PAGE_SIZE = 50;

const AI_MODEL_STATUS_LABELS: Record<AIModelStatus, string> = {
  active: 'Đang hoạt động',
  draft: 'Bản nháp',
  archived: 'Đã lưu trữ',
};

export interface AdminAIModelsSectionProps {
  onMutated?: () => void;
}

export const AdminAIModelsSection: React.FC<AdminAIModelsSectionProps> = ({
  onMutated,
}) => {
  const { start, pending } = useRequestScope();
  const [loadError, setLoadError] = useState(false);
  const selectedModelRef = useRef('');
  const [models, setModels] = useState<AIModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [labels, setLabels] = useState<AILabel[]>([]);
  const [labelsTotal, setLabelsTotal] = useState<number>(0);
  const [labelsOffset, setLabelsOffset] = useState<number>(0);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error';
    code?: string;
    text: string;
  } | null>(null);
  const [pendingActivateModel, setPendingActivateModel] =
    useState<AIModel | null>(null);

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [newVersion, setNewVersion] = useState('');
  const [newFamily, setNewFamily] = useState('yolo11n');
  const [newDataset, setNewDataset] = useState('vn-kitchen-20c-v2');
  const [newArtifactRef, setNewArtifactRef] = useState(
    'weights/yolo/ingredients_best.pt'
  );
  const [newThreshold, setNewThreshold] = useState<number>(0.25);
  const [newClassCount, setNewClassCount] = useState<number>(20);

  const [newClassIndex, setNewClassIndex] = useState<number>(0);
  const [newClassName, setNewClassName] = useState<string>('');
  const [newClassIngId, setNewClassIngId] = useState<string>('');

  const { requestDiscard, markSaved } = useUnsavedChanges(
    isRegisterModalOpen
      ? 'register'
      : selectedModelId
        ? `label:${selectedModelId}`
        : null,
    JSON.stringify(
      isRegisterModalOpen
        ? [
            newVersion,
            newFamily,
            newDataset,
            newArtifactRef,
            newThreshold,
            newClassCount,
          ]
        : [newClassIndex, newClassName, newClassIngId]
    ),
    pending.has('write')
  );
  const dialogRef = useManagedDialog(isRegisterModalOpen, () =>
    requestDiscard(() => setIsRegisterModalOpen(false))
  );

  const validLabelIngredients = ingredients.filter(
    (ing) => ing.is_active && ing.category !== 'pantry'
  );

  const loadModelsAndIngredients = async (preferredModelId?: string) => {
    const request = start('read', true);
    if (!request) return;
    setLoadError(false);
    setBanner((prev) => (prev?.tone === 'error' ? null : prev));
    setIsLoading(true);
    try {
      const [modRes, ingRes] = await Promise.all([
        listAdminAIModels(30, 0, request.signal),
        listAdminIngredients(undefined, null, 200, 0, request.signal),
      ]);
      if (!request.isCurrent()) return;
      setModels(modRes.items);
      setIngredients(ingRes.items);
      const targetModelId =
        preferredModelId || selectedModelRef.current || modRes.items[0]?.id || '';
      selectedModelRef.current = targetModelId;
      setSelectedModelId(targetModelId);
      const firstValidIng = ingRes.items.find(
        (i) => i.is_active && i.category !== 'pantry'
      );
      if (!newClassIngId && firstValidIng) {
        setNewClassIngId(firstValidIng.id);
      }
      if (targetModelId) await handleSelectModel(targetModelId, true, 0);
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setLoadError(true);
      setBanner({
        tone: 'error',
        code: err instanceof ApiClientError ? err.code : undefined,
        text:
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách mô hình nhận diện AI.',
      });
    } finally {
      if (request.isCurrent()) {
        setIsLoading(false);
      }

      request.finish();
    }
  };

  useEffect(() => {
    void loadModelsAndIngredients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectModel = (
    modelId: string,
    internal = false,
    nextOffset = 0
  ) => {
    const loadSelectedModel = async () => {
      const request = start('labels', true);
      if (!request) return;
      selectedModelRef.current = modelId;
      setSelectedModelId(modelId);
      setLabelsOffset(nextOffset);
      setLabels([]);
      try {
        const response = await listAdminAILabels(
          modelId,
          LABELS_PAGE_SIZE,
          nextOffset,
          request.signal
        );
        if (request.isCurrent()) {
          setLabels(response.items);
          setLabelsTotal(response.total);
        }
      } catch {
        if (request.isCurrent()) {
          setBanner({
            tone: 'error',
            text: 'Chưa tải được nhãn của mô hình đã chọn. Hãy chọn lại mô hình để thử lại.',
          });
        }
      } finally {
        request.finish();
      }
    };
    if (!internal && modelId !== selectedModelId) {
      requestDiscard(() => void loadSelectedModel());
      return;
    }
    void loadSelectedModel();
  };

  const handleRegisterModel = async (e: React.FormEvent) => {
    e.preventDefault();
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const created = await registerAdminAIModel(
        {
          version: newVersion.trim(),
          family: newFamily.trim(),
          dataset_version: newDataset.trim(),
          artifact_ref: newArtifactRef.trim(),
          confidence_threshold: newThreshold,
          class_count: Math.max(1, Math.round(newClassCount) || 20),
        },
        request.signal
      );
      if (!request.isCurrent()) return;
      setNewVersion('');
      setIsRegisterModalOpen(false);
      setBanner({
        tone: 'success',
        text: `Đã đăng ký phiên bản mô hình nháp "${created.version}".`,
      });
      await loadModelsAndIngredients(created.id);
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
            : 'Không thể đăng ký phiên bản mô hình AI mới.',
      });
    } finally {
      request.finish();
    }
  };

  const handleActivateOrRollback = async (model: AIModel) => {
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      const updated = await setAdminAIModelStatus(
        model.id,
        'active',
        request.signal
      );
      if (!request.isCurrent()) return;
      setBanner({
        tone: 'success',
        text: `Đã chuyển mô hình "${updated.version}" sang trạng thái Đang hoạt động.`,
      });
      await loadModelsAndIngredients(updated.id);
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
            : 'Không thể kích hoạt mô hình AI.',
      });
    } finally {
      request.finish();
    }
  };

  const handleCreateLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModelId) return;
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      await createAdminAILabel(
        {
          model_id: selectedModelId,
          class_index: newClassIndex,
          class_name: newClassName.trim(),
          ingredient_id: newClassIngId,
        },
        request.signal
      );
      if (!request.isCurrent()) return;
      setNewClassName('');
      setNewClassIndex((prev) => prev + 1);
      markSaved(JSON.stringify([newClassIndex + 1, '', newClassIngId]));
      const lblRes = await listAdminAILabels(
        selectedModelId,
        LABELS_PAGE_SIZE,
        labelsOffset,
        request.signal
      );
      if (!request.isCurrent()) return;
      setLabels(lblRes.items);
      setLabelsTotal(lblRes.total);
      setBanner({
        tone: 'success',
        text: 'Đã thêm ánh xạ nhãn lớp AI mới.',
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
            : 'Không thể tạo ánh xạ nhãn lớp AI.',
      });
    } finally {
      request.finish();
    }
  };

  const handleRemapLabel = async (labelId: string, ingredientId: string) => {
    const request = start('write', false);
    if (!request) return;
    setBanner(null);
    try {
      await patchAdminAILabel(
        labelId,
        { ingredient_id: ingredientId },
        request.signal
      );
      if (!request.isCurrent()) return;
      const lblRes = await listAdminAILabels(
        selectedModelId,
        LABELS_PAGE_SIZE,
        labelsOffset,
        request.signal
      );
      if (!request.isCurrent()) return;
      setLabels(lblRes.items);
      setLabelsTotal(lblRes.total);
      setBanner({
        tone: 'success',
        text: 'Đã cập nhật ánh xạ nguyên liệu cho nhãn AI.',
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
            : 'Không thể sửa ánh xạ nhãn trên mô hình hiện tại.',
      });
    } finally {
      request.finish();
    }
  };

  const selectedModel = models.find((m) => m.id === selectedModelId) ?? null;
  const activeModel = models.find((m) => m.status === 'active') ?? null;

  const registerModalNode = isRegisterModalOpen ? (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-model-title"
      className="fv-dialog-overlay fixed inset-0 z-modal flex items-center justify-center bg-cms-ink/45 p-4 backdrop-blur-[1px]"
    >
      <form
        onSubmit={handleRegisterModel}
        data-testid="admin-register-model-form"
        className="fv-dialog-panel relative w-full max-w-lg space-y-4 rounded-card border border-cms-border-strong bg-cms-panel p-6 text-cms-ink shadow-[0_24px_56px_rgba(24,21,18,0.24)]"
      >
        <button
          type="button"
          aria-label="Đóng hộp thoại"
          onClick={() => requestDiscard(() => setIsRegisterModalOpen(false))}
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-cms-muted hover:bg-cms-chip hover:text-cms-ink sm:right-4 sm:top-4 sm:h-9 sm:w-9"
          disabled={pending.has('write')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <h2
          id="register-model-title"
          className="pr-10 text-[19px] font-bold text-cms-ink"
        >
          Đăng ký phiên bản mô hình AI nháp
        </h2>

        {banner?.tone === 'error' && (
          <InlineAlert tone="danger">{banner.text}</InlineAlert>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="block text-[13px] font-semibold text-cms-ink">
            Phiên bản mô hình
            <input
              type="text"
              required
              data-testid="admin-model-version-input"
              value={newVersion}
              onChange={(e) => setNewVersion(e.target.value)}
              placeholder="yolo11n-foodvision-v2"
              className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
              disabled={pending.has('write')}
            />
          </label>
          <label className="block text-[13px] font-semibold text-cms-ink">
            Kiến trúc mô hình
            <input
              type="text"
              required
              value={newFamily}
              onChange={(e) => setNewFamily(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
              disabled={pending.has('write')}
            />
          </label>
          <label className="block text-[13px] font-semibold text-cms-ink">
            Phiên bản bộ dữ liệu
            <input
              type="text"
              required
              value={newDataset}
              onChange={(e) => setNewDataset(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
              disabled={pending.has('write')}
            />
          </label>
          <label className="block text-[13px] font-semibold text-cms-ink">
            Ngưỡng tin cậy (0.05 – 0.95)
            <input
              type="number"
              step="0.05"
              min={0.05}
              max={0.95}
              value={newThreshold}
              onChange={(e) => setNewThreshold(Number(e.target.value))}
              className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal tabular-nums sm:min-h-[40px]"
              disabled={pending.has('write')}
            />
          </label>
          <label className="block text-[13px] font-semibold text-cms-ink">
            Số lớp nhận diện dự kiến
            <input
              type="number"
              min={1}
              max={200}
              required
              value={newClassCount}
              onChange={(e) => setNewClassCount(Number(e.target.value))}
              className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal tabular-nums sm:min-h-[40px]"
              disabled={pending.has('write')}
            />
          </label>
          <label className="block text-[13px] font-semibold text-cms-ink">
            Đường dẫn tệp trọng số
            <input
              type="text"
              required
              value={newArtifactRef}
              onChange={(e) => setNewArtifactRef(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-chip border border-cms-input-border bg-cms-input px-3 text-[13.5px] font-normal sm:min-h-[40px]"
              disabled={pending.has('write')}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-[12.5px] text-cms-muted" role="status">
            {pending.has('write') ? 'Đang lưu…' : ''}
          </span>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => requestDiscard(() => setIsRegisterModalOpen(false))}
              className="min-h-[44px] rounded-chip border border-cms-control-border px-4 text-[13px] font-semibold text-cms-ink sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Hủy
            </button>
            <button
              type="submit"
              data-testid="admin-register-model-submit"
              className="min-h-[44px] rounded-chip bg-cms-primary px-5 text-[13px] font-semibold text-white hover:bg-cms-primary-hover sm:min-h-[38px]"
              disabled={pending.has('write')}
            >
              Đăng ký mô hình
            </button>
          </div>
        </div>
      </form>
    </div>
  ) : null;

  return (
    <div data-testid="admin-ai-models-section" className="space-y-6">
      <ActionToast message={banner?.tone === 'success' ? banner.text : null} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold tracking-tight text-cms-ink">
              Mô hình Nhận diện AI &amp; Nhãn lớp
            </h1>
            <AdminHeaderStatus
              isWriting={pending.has('write')}
              isLoading={isLoading}
            />
          </div>
          <p className="mt-1 text-[13.5px] text-cms-body">
            Quản lý phiên bản trọng số nhận diện, ánh xạ nhãn nguyên liệu và
            chuyển đổi phiên bản đang chạy trên toàn hệ thống.
          </p>
        </div>

        <button
          type="button"
          data-testid="admin-open-register-model-btn"
          onClick={() => {
            setBanner(null);
            setIsRegisterModalOpen(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm bg-cms-primary px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-cms-primary-hover sm:min-h-[40px]"
          disabled={pending.has('write')}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Đăng ký mô hình mới</span>
        </button>
      </div>

      {loadError && (
        <AdminLoadErrorBar
          hasStaleData={models.length > 0}
          disabled={pending.has('write') || isLoading}
          onRetry={() => void loadModelsAndIngredients()}
        />
      )}

      {banner?.tone === 'error' && !isRegisterModalOpen && (
        <div
          role="alert"
          data-testid="admin-ai-banner"
          data-error-code={banner.code ?? ''}
          className="rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13.5px] text-cms-danger"
        >
          {banner.code && (
            <strong className="mr-2 font-bold">[{banner.code}]</strong>
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {loadError && models.length === 0 ? null : isLoading && models.length === 0 ? (
        <div className="h-36 animate-pulse rounded-panel bg-cms-chip" />
      ) : (
        <>
          {/* DẢI PHIÊN BẢN MÔ HÌNH */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {models.map((mod) => {
              const isSelected = mod.id === selectedModelId;
              return (
                <div
                  key={mod.id}
                  data-testid={`admin-model-row-${mod.version}`}
                  className={`flex flex-col justify-between rounded-panel border p-4 transition ${isSelected
                    ? 'border-cms-primary bg-cms-surface'
                    : 'border-cms-border bg-cms-surface/80 hover:border-cms-ink'
                    }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSelectModel(mod.id, false, 0)}
                        className="min-h-[44px] text-left text-[15px] font-bold text-cms-ink hover:text-cms-primary sm:min-h-0"
                        disabled={pending.has('write')}
                      >
                        {mod.version}
                      </button>
                      <span
                        data-testid={`admin-model-status-${mod.version}`}
                        data-status={mod.status}
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${mod.status === 'active'
                          ? 'bg-cms-ink text-cms-surface'
                          : mod.status === 'draft'
                            ? 'bg-cms-accent-soft text-cms-danger'
                            : 'bg-cms-chip text-cms-muted'
                          }`}
                      >
                        {AI_MODEL_STATUS_LABELS[mod.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] text-cms-muted tabular-nums">
                      {mod.family} · {mod.dataset_version} · Ngưỡng tin cậy ≥{' '}
                      {mod.confidence_threshold}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-cms-divider pt-3">
                    <button
                      type="button"
                      onClick={() => void handleSelectModel(mod.id, false, 0)}
                      className="min-h-[44px] text-[12.5px] font-semibold text-cms-ink hover:text-cms-primary sm:min-h-[34px]"
                      disabled={pending.has('write')}
                    >
                      {isSelected ? 'Đang xem nhãn lớp' : 'Xem nhãn lớp →'}
                    </button>

                    {mod.status !== 'active' && (
                      <button
                        type="button"
                        data-testid={`admin-activate-model-${mod.version}`}
                        onClick={() => setPendingActivateModel(mod)}
                        className="min-h-[44px] rounded-chip bg-cms-primary px-3.5 py-1 text-[12px] font-semibold text-white hover:bg-cms-primary-hover sm:min-h-[34px]"
                        disabled={pending.has('write')}
                      >
                        {mod.status === 'archived'
                          ? 'Khôi phục phiên bản'
                          : 'Kích hoạt'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* BẢNG NHÃN LỚP ÁNH XẠ NGUYÊN LIỆU */}
          <div className="overflow-hidden rounded-panel border border-cms-border bg-cms-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cms-divider bg-cms-subtle px-4 py-3.5">
              <div>
                <h2 className="text-[15px] font-bold text-cms-ink tabular-nums">
                  Bảng ánh xạ lớp nhận diện ({labelsTotal} lớp)
                </h2>
                {selectedModel && (
                  <p className="text-[12px] text-cms-muted">
                    Phiên bản đang chọn: {selectedModel.version} (
                    {AI_MODEL_STATUS_LABELS[selectedModel.status]})
                  </p>
                )}
              </div>

              {selectedModel && selectedModel.status !== 'draft' && (
                <span
                  data-testid="admin-model-immutable-note"
                  className="inline-flex items-center gap-1.5 rounded-full bg-cms-chip px-3 py-1 text-[12px] font-medium text-cms-body"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Đã khóa chỉnh sửa vì mô hình ở trạng thái{' '}
                    {AI_MODEL_STATUS_LABELS[selectedModel.status]}
                  </span>
                </span>
              )}
            </div>

            {selectedModel?.status === 'draft' && (
              <form
                onSubmit={handleCreateLabel}
                data-testid="admin-create-label-form"
                className="flex flex-wrap items-end gap-3 border-b border-cms-divider bg-cms-input px-4 py-3.5"
              >
                <label className="text-[12px] font-semibold text-cms-ink">
                  Chỉ số lớp
                  <input
                    type="number"
                    min={0}
                    max={199}
                    required
                    value={newClassIndex}
                    onChange={(e) => setNewClassIndex(Number(e.target.value))}
                    className="mt-1 block min-h-[44px] w-20 rounded-chip border border-cms-input-border bg-white px-2.5 text-[13px] tabular-nums sm:min-h-[36px]"
                    disabled={pending.has('write')}
                  />
                </label>
                <label className="text-[12px] font-semibold text-cms-ink">
                  Tên lớp YOLO
                  <input
                    type="text"
                    required
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="tomato"
                    className="mt-1 block min-h-[44px] w-36 rounded-chip border border-cms-input-border bg-white px-2.5 text-[13px] sm:min-h-[36px]"
                    disabled={pending.has('write')}
                  />
                </label>
                <label className="min-w-[180px] flex-1 text-[12px] font-semibold text-cms-ink">
                  Nguyên liệu ánh xạ (không gồm gia vị cơ bản)
                  <select
                    value={newClassIngId}
                    onChange={(e) => setNewClassIngId(e.target.value)}
                    className="mt-1 block min-h-[44px] w-full rounded-chip border border-cms-input-border bg-white px-2.5 text-[13px] sm:min-h-[36px]"
                    disabled={pending.has('write')}
                  >
                    {validLabelIngredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name_vi}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  data-testid="admin-add-label-submit"
                  className="min-h-[44px] rounded-chip bg-cms-ink px-4 text-[12.5px] font-semibold text-cms-surface sm:min-h-[36px]"
                  disabled={pending.has('write')}
                >
                  + Thêm ánh xạ
                </button>
              </form>
            )}

            <div role="region" aria-label="Bảng dữ liệu — cuộn ngang để xem đầy đủ" tabIndex={0} className="fv-table-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13.5px] tabular-nums">
                <thead>
                  <tr className="border-b border-cms-divider text-[12px] font-semibold text-cms-muted">
                    <th className="px-4 py-2.5">Chỉ số lớp</th>
                    <th className="px-4 py-2.5">Tên lớp YOLO</th>
                    <th className="px-4 py-2.5">Nguyên liệu chuẩn ánh xạ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cms-divider">
                  {labels.map((lbl) => (
                    <tr
                      key={lbl.id}
                      data-testid={`admin-ai-label-row-${lbl.class_index}`}
                      className="hover:bg-cms-subtle/60"
                    >
                      <td className="px-4 py-2.5 font-bold text-cms-primary">
                        #{lbl.class_index}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-cms-ink">
                        {lbl.class_name}
                      </td>
                      <td className="px-4 py-2.5">
                        <select
                          aria-label={`Nguyên liệu cho lớp ${lbl.class_name}`}
                          value={lbl.ingredient_id}
                          disabled={
                            pending.has('write') ||
                            selectedModel?.status !== 'draft'
                          }
                          onChange={(e) =>
                            void handleRemapLabel(lbl.id, e.target.value)
                          }
                          className="min-h-[44px] w-full max-w-xs rounded-chip border border-cms-input-border bg-cms-input px-2.5 text-[13px] disabled:bg-cms-subtle/60 disabled:text-cms-body sm:min-h-[34px]"
                        >
                          {validLabelIngredients.map((ing) => (
                            <option key={ing.id} value={ing.id}>
                              {ing.name_vi}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <AdminPaginationBar
              total={labelsTotal}
              limit={LABELS_PAGE_SIZE}
              offset={labelsOffset}
              disabled={pending.has('write') || isLoading}
              onPageChange={(nextOffset) =>
                void handleSelectModel(selectedModelId, true, nextOffset)
              }
              testIdPrefix="admin-ai-labels-pagination"
            />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingActivateModel)}
        title={
          pendingActivateModel?.status === 'archived'
            ? 'Khôi phục phiên bản mô hình AI này?'
            : 'Kích hoạt mô hình AI lên hệ thống?'
        }
        description={
          pendingActivateModel ? (
            <div className="space-y-2">
              <p>
                Phiên bản{' '}
                <strong className="font-semibold text-ink">
                  {pendingActivateModel.version}
                </strong>{' '}
                sẽ lập tức được áp dụng cho toàn bộ lượt quét ảnh nguyên liệu
                của người dùng.
              </p>
              {activeModel && activeModel.id !== pendingActivateModel.id && (
                <p>
                  Phiên bản đang hoạt động hiện tại (
                  <strong className="font-semibold text-ink">
                    {activeModel.version}
                  </strong>
                  ) sẽ tự động chuyển sang trạng thái Đã lưu trữ.
                </p>
              )}
            </div>
          ) : null
        }
        confirmLabel={
          pendingActivateModel?.status === 'archived'
            ? 'Xác nhận khôi phục'
            : 'Xác nhận kích hoạt'
        }
        cancelLabel="Hủy bỏ"
        confirmVariant="danger"
        isLoading={pending.has('write')}
        testId="admin-activate-model-dialog"
        confirmTestId="admin-confirm-activate-model-btn"
        cancelTestId="admin-cancel-activate-model-btn"
        onConfirm={() => {
          const target = pendingActivateModel;
          setPendingActivateModel(null);
          if (target) void handleActivateOrRollback(target);
        }}
        onCancel={() => setPendingActivateModel(null)}
      />

      {registerModalNode &&
        (typeof document !== 'undefined' && document.body
          ? createPortal(registerModalNode, document.body)
          : registerModalNode)}
      <ConfirmDialogHost />
    </div>
  );
};
