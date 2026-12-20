import { useRequestScope } from '../../shared/utils/useRequestScope';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useAuth } from '../auth/AuthContext';
import { ApiClientError } from '../../shared/api/client';
import { detectIngredientsFromImage } from '../../shared/api/aiDetectApi';
import { DetectResponse, Ingredient } from '../../shared/api/types';
import { ScanPicker } from './components/ScanPicker';
import { ScanExtras } from './components/ScanExtras';
import { matchesIngredientQuery } from '../../shared/utils/vietnamese';
import { BoundingBoxStage } from './components/BoundingBoxStage';

export interface VisionScanPanelProps {
  catalogIngredients: Ingredient[];
  pantryIngredientIds?: string[];
  onConfirmHitlIngredients: (
    confirmedIngredients: Ingredient[],
    scanId: string | null
  ) => void;
  onFallbackToManual: () => void;
  onClose: () => void;
}

interface ErrorState {
  status: number;
  code: string;
  message: string;
  canRetry: boolean;
}

export const VisionScanPanel: React.FC<VisionScanPanelProps> = ({
  catalogIngredients,
  pantryIngredientIds = [],
  onConfirmHitlIngredients,
  onFallbackToManual,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { start, cancel } = useRequestScope(user?.id ?? 'guest');
  const mounted = useRef(false);
  const scanGeneration = useRef(0);
  const hasApplied = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; scanGeneration.current += 1; };
  }, []);

  const handleClose = () => {
    scanGeneration.current += 1;
    cancel('scan');
    onClose();
  };
  const modalRef = useManagedDialog(true, handleClose);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exifOrientation, setExifOrientation] = useState<number>(1);
  const [isScanning, setIsScanning] = useState(false);
  const [errorState, setErrorState] = useState<ErrorState | null>(null);
  const [detectResult, setDetectResult] = useState<DetectResponse | null>(null);
  const [saveHistoryOptIn, setSaveHistoryOptIn] = useState<boolean>(false);

  const [extras, setExtras] = useState<Ingredient[]>([]);
  const [relabelFilterById, setRelabelFilterById] = useState<Record<string, string>>({});
  const [checkedClearIds, setCheckedClearIds] = useState<Set<string>>(
    () => new Set()
  );
  const [checkedUncertainIds, setCheckedUncertainIds] = useState<Set<string>>(
    () => new Set()
  );
  const [relabelMap, setRelabelMap] = useState<Record<string, string>>({});
  const [hoveredIngredientId, setHoveredIngredientId] = useState<string | null>(
    null
  );

  const validNonPantryIngredients = catalogIngredients.filter(
    (item) => item.category !== 'pantry' && item.is_active
  );
  const ingredientById = new Map(
    validNonPantryIngredients.map((item) => [item.id, item] as const)
  );

  const revokeCurrentPreview = () => {
    if (
      previewUrlRef.current &&
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  useEffect(() => () => revokeCurrentPreview(), []);

  const handleManual = () => {
    scanGeneration.current += 1;
    cancel('scan');
    onFallbackToManual();
  };
  const runDetection = async (file: File) => {
    if (!mounted.current) return;
    scanGeneration.current += 1;
    hasApplied.current = false;
    const request = start('scan');
    if (!request) return;
    revokeCurrentPreview();
    setPreviewUrl(null);
    setCheckedClearIds(new Set());
    setCheckedUncertainIds(new Set());
    setRelabelMap({});
    setHoveredIngredientId(null);
    setExtras([]);
    setRelabelFilterById({});
    setSelectedFile(file);
    setErrorState(null);
    setDetectResult(null);
    setIsScanning(true);

    let previewStarted = false;
    const showPreview = () => {
      if (!request.isCurrent() || previewStarted) return;
      previewStarted = true;
      if (typeof URL.createObjectURL !== 'function') {
        // Older browsers without object URLs can still preview a validated file.
        const reader = new FileReader();
        const generation = scanGeneration.current;
        reader.onload = () => {
          if (mounted.current && generation === scanGeneration.current && typeof reader.result === 'string') {
            setPreviewUrl(reader.result);
          }
        };
        reader.readAsDataURL(file);
        return;
      }
      previewUrlRef.current = URL.createObjectURL(file);
      setPreviewUrl(previewUrlRef.current);
    };

    try {
      const { response, inspection } = await detectIngredientsFromImage(file, {
        saveHistory: isAuthenticated && saveHistoryOptIn,
        signal: request.signal,
        onValidated: showPreview,
      });

      if (!request.isCurrent()) return;
      showPreview();
      setExifOrientation(inspection.exifOrientation);
      setDetectResult(response);

      setCheckedClearIds(
        new Set(response.clear_ingredients.map((item) => item.ingredient_id))
      );
      setCheckedUncertainIds(new Set());
      setRelabelMap({});
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      if (err instanceof ApiClientError) {
        const canRetry = err.status >= 500 || err.status === 429 || err.status === 401;
        setErrorState({
          status: err.status,
          code: err.code,
          message: err.message,
          canRetry,
        });
      } else {
        setErrorState({
          status: 500,
          code: 'NETWORK_ERROR',
          message:
            'Chưa kết nối được dịch vụ nhận diện ảnh. Bạn có thể thử lại hoặc tự gõ tên nguyên liệu.',
          canRetry: true,
        });
      }
    } finally {
      if (request.isCurrent()) setIsScanning(false);
      request.finish();
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void runDetection(file);
  };

  const handleToggleClear = (id: string) => {
    setCheckedClearIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleUncertain = (originalId: string) => {
    setCheckedUncertainIds((prev) => {
      const next = new Set(prev);
      if (next.has(originalId)) {
        next.delete(originalId);
      } else {
        next.add(originalId);
      }
      return next;
    });
  };

  const handleRelabelUncertain = (originalId: string, nextTargetId: string) => {
    setRelabelMap((prev) => ({
      ...prev,
      [originalId]: nextTargetId,
    }));
    setCheckedUncertainIds((prev) => {
      const next = new Set(prev);
      next.add(originalId);
      return next;
    });
  };

  const resolvedConfirmedIngredients: Ingredient[] = (() => {
    if (!detectResult) return [];
    const seenIds = new Set<string>();
    const list: Ingredient[] = [];

    const pushById = (id: string, fallbackNameVi: string) => {
      if (!id || seenIds.has(id) || pantryIngredientIds.includes(id)) return;
      const known = catalogIngredients.find((item) => item.id === id);
      if (known && (!known.is_active || known.category === 'pantry')) return;
      const found = ingredientById.get(id);
      if (found) {
        seenIds.add(found.id);
        list.push(found);
      } else {
        seenIds.add(id);
        list.push({
          id,
          slug: id,
          name_vi: fallbackNameVi,
          category: 'other',
          is_active: true,
        });
      }
    };

    for (const item of detectResult.clear_ingredients) {
      if (checkedClearIds.has(item.ingredient_id)) {
        pushById(item.ingredient_id, item.name_vi);
      }
    }

    for (const item of detectResult.uncertain_ingredients) {
      if (checkedUncertainIds.has(item.ingredient_id)) {
        const targetId = relabelMap[item.ingredient_id] ?? item.ingredient_id;
        const targetObj = ingredientById.get(targetId);
        pushById(targetId, targetObj?.name_vi ?? item.name_vi);
      }
    }

    for (const extra of extras) {
      if (ingredientById.has(extra.id)) pushById(extra.id, extra.name_vi);
    }
    return list;
  })();

  const relabelOverlayInfo: Record<string, { id: string; name_vi: string }> = {};
  Object.entries(relabelMap).forEach(([origId, targetId]) => {
    const found = ingredientById.get(targetId);
    if (found) {
      relabelOverlayInfo[origId] = { id: found.id, name_vi: found.name_vi };
    }
  });

  const handleApplyHitl = () => {
    if (hasApplied.current || isScanning || resolvedConfirmedIngredients.length === 0 || !detectResult) return;
    hasApplied.current = true;
    onConfirmHitlIngredients(resolvedConfirmedIngredients, extras.length ? null : detectResult.scan_id);
  };

  const handleResetScan = () => {
    scanGeneration.current += 1;
    cancel('scan');
    hasApplied.current = false;
    setIsScanning(false);
    setCheckedClearIds(new Set());
    setCheckedUncertainIds(new Set());
    setRelabelMap({});
    setHoveredIngredientId(null);
    setExtras([]);
    setRelabelFilterById({});
    revokeCurrentPreview();
    setPreviewUrl(null);
    setSelectedFile(null);
    setDetectResult(null);
    setErrorState(null);
    setExifOrientation(1);
  };

  const resetScanRef = useRef(handleResetScan);
  resetScanRef.current = handleResetScan;

  useEffect(() => {
    resetScanRef.current();
    setSaveHistoryOptIn(false);
  }, [user?.id]);

  const review = detectResult && (detectResult.clear_ingredients.length > 0 ||
    detectResult.uncertain_ingredients.length > 0);
  const state = isScanning ? 'scanning' : errorState ? 'error' : review ? 'review' : detectResult ? 'empty' : 'pick';
  const titles = {
    pick: 'Quét nguyên liệu bằng AI',
    scanning: 'Đang nhận diện nguyên liệu…',
    review: 'Kiểm tra nguyên liệu',
    empty: 'Chưa nhận diện được nguyên liệu',
    error: 'Chưa thể quét ảnh',
  };
  const titleRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousState = useRef(state);
  useEffect(() => {
    if (previousState.current !== state) {
      if (contentRef.current) contentRef.current.scrollTop = 0;
      titleRef.current?.focus({ preventScroll: true });
    }
    previousState.current = state;
  }, [state]);

  const preview = previewUrl && (
    <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-card bg-canvas">
      <img src={previewUrl} alt="Ảnh nguyên liệu đã chọn" className="block max-h-[35dvh] max-w-full object-contain" />
      {isScanning && <span aria-hidden="true" className="fv-scan-line pointer-events-none absolute inset-0" />}
    </div>
  );

  const dialogNode = (
    <div ref={modalRef} tabIndex={-1} role="dialog" aria-modal="true"
      aria-labelledby="vision-dialog-title" data-testid="vision-scan-panel" data-state={state}
      className="fixed inset-0 z-modal flex items-center justify-center bg-ink/50 backdrop-blur-[2px] sm:p-4">
      <div className={`fv-safe-top fv-safe-bottom flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-surface text-ink shadow-popover sm:h-auto sm:max-h-[92dvh] sm:rounded-hero ${
        review ? 'max-w-4xl' : 'max-w-[660px]'
      }`}>
        <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-4 pt-2 sm:px-7 sm:pt-6">
          <div className="min-w-0">
            <h2 ref={titleRef} tabIndex={-1} id="vision-dialog-title"
              className="font-serif text-2xl font-bold leading-tight tracking-tight outline-none sm:text-[28px]">
              {titles[state]}
            </h2>
            {state === 'pick' && <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Đặt nguyên liệu ở nơi đủ sáng và tránh để chúng che nhau.
            </p>}
            {review && <p className="mt-1.5 text-sm text-muted">Chỉ những mục bạn chọn mới được thêm vào giỏ.</p>}
          </div>
          <button type="button" aria-label="Đóng hộp thoại quét ảnh" onClick={handleClose}
            className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted hover:bg-warm hover:text-ink">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          data-testid="vision-file-input"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInputChange}
          tabIndex={-1}
          className="sr-only"
        />
        <input
          ref={cameraInputRef}
          type="file"
          data-testid="vision-camera-input"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleFileInputChange}
          tabIndex={-1}
          className="sr-only"
        />


        <div ref={contentRef} className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-7 sm:pb-6">
          {state === 'pick' && (
            <>
              <ScanPicker onFile={runDetection} onChoose={() => fileInputRef.current?.click()}
                onCamera={() => cameraInputRef.current?.click()} />
              <div data-testid="vision-save-history-bar" className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-sm leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-olive" aria-hidden="true" />
                <div>
                  <p>Hệ thống xóa thông tin vị trí trước khi nhận diện và không lưu ảnh gốc.</p>
                  {isAuthenticated ? (
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                      <input type="checkbox" data-testid="vision-save-history-toggle" checked={saveHistoryOptIn}
                        onChange={event => setSaveHistoryOptIn(event.target.checked)} className="h-4 w-4 accent-primary" />
                      Lưu kết quả nhận diện vào lịch sử cá nhân
                    </label>
                  ) : (
                    <button type="button" data-testid="vision-save-history-login-btn"
                      onClick={() => { handleClose(); openAuthModal('signin'); }}
                      className="min-h-11 text-left font-semibold text-primary hover:underline">
                      Đăng nhập để lưu lịch sử
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {isScanning && (
            <div data-testid="vision-scanning-state" role="status" className="text-center">
              {preview}
              <p className="mt-4 text-sm text-muted">Bạn sẽ được kiểm tra kết quả trước khi thêm vào giỏ.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={handleResetScan} className="min-h-11 rounded-control border border-border-strong px-4 font-semibold hover:bg-warm">Hủy quét</button>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="min-h-11 px-4 font-semibold text-primary hover:underline">Chọn ảnh khác</button>
              </div>
            </div>
          )}

          {(state === 'empty' || errorState) && (
            <div className="space-y-4">
              {preview}
              {errorState ? (
                <p role="alert" data-testid="vision-error-banner" data-error-code={errorState.code}
                  className="rounded-control bg-danger-soft p-4 text-sm text-danger">{errorState.message}</p>
              ) : (
                <p role="status" data-testid="hitl-empty-detections" className="text-sm leading-relaxed text-muted">
                  Thử chụp gần hơn ở nơi đủ sáng. Đặt từng nguyên liệu tách nhau để máy ảnh nhìn rõ.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {errorState?.canRetry && selectedFile && (
                  <button type="button" data-testid="vision-retry-btn" onClick={() => void runDetection(selectedFile)}
                    className="min-h-11 rounded-control bg-primary px-4 font-semibold text-white hover:bg-primary-hover">Thử lại</button>
                )}
                <button type="button" data-testid="vision-change-image-btn" onClick={handleResetScan}
                  className="min-h-11 rounded-control border border-border-strong px-4 font-semibold hover:bg-warm">Quét ảnh khác</button>
                <button type="button" data-testid="fallback-manual-input-btn" onClick={handleManual}
                  className="min-h-11 px-3 font-semibold text-primary hover:underline">Chọn thủ công</button>
              </div>
            </div>
          )}

          {detectResult?.scan_id && <p className="mb-3 text-sm text-muted">Lịch sử lưu kết quả nhận diện ban đầu. Các chỉnh sửa chỉ dùng cho lần tìm món này.</p>}
          {review && detectResult && (
            <div className="grid min-w-0 items-start gap-4 md:grid-cols-2 md:gap-6">
              <div className="min-w-0 md:sticky md:top-0">
                {previewUrl && (
                  <BoundingBoxStage
                    imageUrl={previewUrl}
                    imageAlt={selectedFile?.name || 'Ảnh nguyên liệu'}
                    detections={detectResult.detections}
                    exifOrientation={exifOrientation}
                    highlightedIngredientId={hoveredIngredientId}
                    confirmedUncertainIds={checkedUncertainIds}
                    relabelByOriginalId={relabelOverlayInfo}
                  />
                )}
              </div>
              <div className="min-w-0">
                {detectResult.clear_ingredients.length > 0 && (
                  <h3 className="font-semibold text-olive-deep">Đã nhận diện ({detectResult.clear_ingredients.length})</h3>
                )}
              <div className="mt-3 divide-y divide-border border-y border-border">
                {detectResult.clear_ingredients.map((item) => {
                  const isChecked = checkedClearIds.has(item.ingredient_id);
                  return (
                    <label
                      key={item.ingredient_id}
                      data-testid={`hitl-clear-item-${item.ingredient_id}`}
                      onMouseEnter={() =>
                        setHoveredIngredientId(item.ingredient_id)
                      }
                      onMouseLeave={() => setHoveredIngredientId(null)}
                      onFocusCapture={() =>
                        setHoveredIngredientId(item.ingredient_id)
                      }
                      onBlurCapture={() => setHoveredIngredientId(null)}
                      className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 py-2.5 select-none"
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            handleToggleClear(item.ingredient_id)
                          }
                          className="h-5 w-5 rounded border-border-strong accent-olive"
                        />
                        <span className="text-[15px] font-medium text-ink">
                          {item.name_vi}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-[6px] bg-olive-soft px-2 py-0.5 text-[12px] font-semibold text-olive-strong tabular-nums">
                        <CheckCircle2
                          className="h-3 w-3 text-olive"
                          aria-hidden="true"
                        />
                        {Math.round(item.max_confidence * 100)}%
                      </span>
                    </label>
                  );
                })}

                {detectResult.uncertain_ingredients.length > 0 && (
                  <div
                    data-testid="hitl-uncertain-alert"
                    className="divide-y divide-border"
                  >
                    <h3 className="pt-4 font-semibold text-warning">Cần xác nhận ({detectResult.uncertain_ingredients.length})</h3>
                    {detectResult.uncertain_ingredients.map(
                      (item, uIdx) => {
                        const isConfirmed = checkedUncertainIds.has(
                          item.ingredient_id
                        );
                        const selectedTargetId =
                          relabelMap[item.ingredient_id] ??
                          item.ingredient_id;
                        const relabelQuery = (
                          relabelFilterById[item.ingredient_id] ?? ''
                        )
                          .trim()
                          .toLowerCase();
                        const filteredRelabelCandidates = relabelQuery
                          ? validNonPantryIngredients.filter((cand) =>
                              cand.id === selectedTargetId || matchesIngredientQuery(cand, relabelQuery)
                            )
                          : validNonPantryIngredients;

                        return (
                          <div
                            key={item.ingredient_id}
                            data-testid={`hitl-uncertain-item-${item.ingredient_id}`}
                            onMouseEnter={() =>
                              setHoveredIngredientId(selectedTargetId)
                            }
                            onMouseLeave={() => setHoveredIngredientId(null)}
                            onFocusCapture={() =>
                              setHoveredIngredientId(selectedTargetId)
                            }
                            onBlurCapture={() =>
                              setHoveredIngredientId(null)
                            }
                            className="relative py-2"
                          >
                            <label
                              htmlFor={`hitl-confirm-checkbox-${item.ingredient_id}`}
                              className="grid min-h-[48px] min-w-0 cursor-pointer grid-cols-[auto,minmax(0,1fr)] items-center gap-x-3 pr-20"
                            >
                              <input
                                id={`hitl-confirm-checkbox-${item.ingredient_id}`}
                                type="checkbox"
                                data-testid={`hitl-confirm-checkbox-${item.ingredient_id}`}
                                checked={isConfirmed}
                                onChange={() =>
                                  handleToggleUncertain(item.ingredient_id)
                                }
                                className="row-span-2 h-5 w-5 shrink-0 rounded border-border-strong accent-primary"
                              />
                              <span className="block break-words text-[15px] font-medium text-ink">
                                {relabelOverlayInfo[item.ingredient_id]
                                  ?.name_vi ?? item.name_vi}
                              </span>
                              <span
                                data-testid={
                                  uIdx === 0
                                    ? 'hitl-review-badge'
                                    : undefined
                                }
                                className="block text-[12px] font-semibold text-warning"
                              >
                                {isConfirmed ? 'Đã chọn' : 'Cần bạn xác nhận'}
                              </span>
                            </label>

                            <details className="w-full text-sm text-muted">
                              <summary className="absolute right-0 top-2 flex min-h-12 cursor-pointer items-center rounded-control px-2 font-semibold text-primary hover:bg-warm">
                                Sửa tên
                              </summary>
                              <div className="space-y-2 pb-2 pt-1">
                                {validNonPantryIngredients.length > 8 && (
                                  <input
                                    type="search"
                                    aria-label={`Lọc nhanh tên thay thế cho ${item.name_vi}`}
                                    value={
                                      relabelFilterById[item.ingredient_id] ??
                                      ''
                                    }
                                    onChange={(e) =>
                                      setRelabelFilterById((prev) => ({
                                        ...prev,
                                        [item.ingredient_id]:
                                          e.target.value,
                                      }))
                                    }
                                    placeholder="Gõ lọc tên nguyên liệu…"
                                    className="min-h-[44px] w-full rounded-chip border border-border-strong bg-surface px-3 text-[13px] text-ink placeholder:text-muted sm:min-h-[36px]"
                                  />
                                )}
                                <select
                                  aria-label={`Đổi nhãn cho ${item.name_vi}`}
                                  data-testid={`hitl-relabel-select-${item.ingredient_id}`}
                                  value={selectedTargetId}
                                  onChange={(e) =>
                                    handleRelabelUncertain(
                                      item.ingredient_id,
                                      e.target.value
                                    )
                                  }
                                  className="min-h-[44px] w-full cursor-pointer rounded-chip border border-border-strong bg-surface px-3 py-1.5 text-[13.5px] font-medium text-ink"
                                >
                                  {!ingredientById.has(item.ingredient_id) && (
                                    <option value={item.ingredient_id}>
                                      {item.name_vi}
                                    </option>
                                  )}
                                  {filteredRelabelCandidates.map((cand) => (
                                    <option key={cand.id} value={cand.id}>
                                      {cand.name_vi}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </details>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </div>

                <ScanExtras ingredients={validNonPantryIngredients} selected={resolvedConfirmedIngredients}
                  extras={extras} onChange={setExtras} />
                <button type="button" onClick={handleManual}
                  className="min-h-11 text-sm font-medium text-muted hover:text-ink hover:underline">Chuyển sang chọn thủ công</button>
              </div>
            </div>
          )}
        </div>
        {review && (
          <div className="mt-auto flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 sm:px-7 sm:py-4">
            <button type="button" data-testid="vision-change-image-btn" onClick={handleResetScan}
              className="min-h-11 rounded-control px-2 text-sm font-semibold text-muted hover:bg-warm">Quét lại</button>
            <button type="button" data-testid="hitl-apply-btn"
              disabled={isScanning || resolvedConfirmedIngredients.length === 0}
              onClick={handleApplyHitl}
              className="min-h-12 rounded-control bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-border disabled:text-muted sm:px-6">
              Thêm vào tủ bếp ({resolvedConfirmedIngredients.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(dialogNode, document.body)
    : dialogNode;
};
