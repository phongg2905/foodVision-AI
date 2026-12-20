import { useRequestScope } from '../../shared/utils/useRequestScope';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, CheckCircle2, Upload, X } from 'lucide-react';
import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useAuth } from '../auth/AuthContext';
import { ApiClientError } from '../../shared/api/client';
import { detectIngredientsFromImage } from '../../shared/api/aiDetectApi';
import { DetectResponse, Ingredient } from '../../shared/api/types';
import { BoundingBoxStage } from './components/BoundingBoxStage';
import {
  createDemoScanFile,
  DemoFixtureKind,
} from './utils/demoScanFixtures';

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
    setSelectedFile(file);
    setErrorState(null);
    setDetectResult(null);
    setIsScanning(true);

    try {
      const { response, inspection } = await detectIngredientsFromImage(file, {
        saveHistory: isAuthenticated && saveHistoryOptIn,
        signal: request.signal,
      });

      if (!request.isCurrent()) return;
      revokeCurrentPreview();
      const nextUrl =
        typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
      previewUrlRef.current = nextUrl;

      setPreviewUrl(nextUrl);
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

  const handleLoadDemoFixture = async (kind: DemoFixtureKind) => {
    const generation = ++scanGeneration.current;
    try {
      const demoFile = await createDemoScanFile(kind);
      if (mounted.current && generation === scanGeneration.current) await runDetection(demoFile);
    } catch {
      if (mounted.current && generation === scanGeneration.current) {
        setErrorState({ status: 500, code: 'SAMPLE_UNAVAILABLE', message: 'Chưa tải được ảnh mẫu. Bạn có thể chọn ảnh của mình hoặc nhập nguyên liệu.', canRetry: false });
      }
    }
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
    onConfirmHitlIngredients(resolvedConfirmedIngredients, detectResult.scan_id);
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

  const showDiagnosticFixtures =
    import.meta.env.DEV || import.meta.env.MODE === 'test';
  const [relabelFilterById, setRelabelFilterById] = useState<
    Record<string, string>
  >({});

  const hasDetections =
    Boolean(detectResult) &&
    ((detectResult?.clear_ingredients.length ?? 0) > 0 ||
      (detectResult?.uncertain_ingredients.length ?? 0) > 0);

  const dialogNode = (
    <div
      ref={modalRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vision-dialog-title"
      data-testid="vision-scan-panel"
      className="fixed inset-0 z-modal flex items-center justify-center bg-ink/50 p-0 sm:p-4 backdrop-blur-[2px]"
    >
      <div className="fv-safe-top fv-safe-bottom relative h-[100dvh] max-h-[100dvh] w-full max-w-4xl overflow-y-auto overscroll-contain border border-border bg-surface p-5 shadow-popover sm:h-auto sm:max-h-[90dvh] sm:rounded-hero sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <h2
            id="vision-dialog-title"
            className="font-serif text-[23px] font-bold text-ink sm:text-[26px]"
          >
            Nhận diện nguyên liệu qua ảnh
          </h2>

          <button
            type="button"
            aria-label="Đóng hộp thoại quét ảnh"
            onClick={handleClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control-sm border border-border-strong bg-canvas text-muted transition hover:bg-ink hover:text-white sm:h-10 sm:w-10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          data-testid="vision-file-input"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInputChange}
          className="sr-only"
        />
        <input
          ref={cameraInputRef}
          type="file"
          data-testid="vision-camera-input"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleFileInputChange}
          className="sr-only"
        />

        {/* TÙY CHỌN LƯU LỊCH SỬ QUÉT OPT-IN (ADR-007) */}
        <div
          data-testid="vision-save-history-bar"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control bg-canvas px-4 py-3 text-[13px]"
        >
          {isAuthenticated ? (
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-ink select-none">
              <input
                type="checkbox"
                data-testid="vision-save-history-toggle"
                checked={saveHistoryOptIn}
                disabled={isScanning}
                onChange={(e) => setSaveHistoryOptIn(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong accent-primary"
              />
              <span className="font-medium">
                Lưu kết quả nhận diện vào lịch sử cá nhân (không lưu ảnh gốc)
              </span>
            </label>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="text-muted">
                Bảo mật ảnh chụp: tự xóa thông tin vị trí trên ảnh và không lưu
                lịch sử khi chưa đăng nhập.
              </span>
              <button
                type="button"
                data-testid="vision-save-history-login-btn"
                onClick={() => {
                  handleClose();
                  openAuthModal('signin');
                }}
                className="inline-flex min-h-[44px] items-center rounded-chip px-2 font-semibold text-primary hover:bg-primary-soft hover:underline sm:min-h-[34px]"
              >
                Đăng nhập để lưu lịch sử
              </button>
            </div>
          )}
        </div>

        {!detectResult && !isScanning && !errorState && (
          <div
            data-testid="vision-dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) {
                void runDetection(dropped);
              }
            }}
            className="mt-5 rounded-card border-2 border-dashed border-border-hover bg-canvas/60 px-6 py-9 text-center transition hover:border-primary"
          >
            <p className="font-serif text-[21px] font-bold text-ink">
              <span className="sm:hidden">Chụp hoặc tải ảnh nguyên liệu</span>
              <span className="hidden sm:inline">
                Kéo thả ảnh nguyên liệu vào đây
              </span>
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-[14px] leading-relaxed text-muted">
              Đặt nguyên liệu đủ sáng, hạn chế chồng lấp (JPG, PNG, WebP tối đa
              5 MB). Bạn luôn kiểm tra lại danh sách trước khi thêm vào tủ bếp.
            </p>

            <div className="mt-5 flex flex-col-reverse items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                data-testid="vision-select-file-btn"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-5 py-2.5 text-[14px] font-semibold text-ink transition hover:border-ink hover:bg-warm sm:border-transparent sm:bg-primary sm:text-white sm:hover:bg-primary-hover"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Chọn ảnh từ máy</span>
              </button>

              <button
                type="button"
                data-testid="vision-open-camera-btn"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-control border border-transparent bg-primary px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-primary-hover sm:border-border-strong sm:bg-surface sm:text-ink sm:hover:border-ink sm:hover:bg-warm"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Mở máy ảnh</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4 text-[12.5px] text-muted">
              <span>Chưa có ảnh? Thử ảnh mẫu:</span>
              <button
                type="button"
                data-testid="demo-fixture-basket-hitl"
                onClick={() => void handleLoadDemoFixture('basket-hitl')}
                className="inline-flex min-h-[44px] items-center rounded-chip border border-border-strong/70 bg-surface px-3 font-semibold text-primary transition hover:border-primary hover:bg-primary-soft sm:min-h-[34px]"
              >
                Rổ rau củ trên bàn
              </button>
              {showDiagnosticFixtures && (
                <>
                  <button
                    type="button"
                    data-testid="demo-fixture-portrait-exif"
                    onClick={() => void handleLoadDemoFixture('portrait-exif')}
                    className="inline-flex min-h-[44px] items-center rounded-chip border border-border bg-surface px-3 font-semibold text-ink transition hover:border-primary hover:text-primary sm:min-h-[34px]"
                  >
                    Ảnh chụp dọc điện thoại
                  </button>
                  <button
                    type="button"
                    data-testid="demo-fixture-blur-empty"
                    onClick={() => void handleLoadDemoFixture('blur-empty')}
                    className="inline-flex min-h-[44px] items-center rounded-chip border border-border bg-surface px-3 font-semibold text-ink transition hover:border-primary hover:text-primary sm:min-h-[34px]"
                  >
                    Ảnh thiếu sáng
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {isScanning && (
          <div
            data-testid="vision-scanning-state"
            aria-live="polite"
            className="py-14 text-center"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-2 border-border border-t-primary"
            />
            <p className="font-serif text-[20px] font-bold text-ink">
              Đang nhận diện nguyên liệu trong ảnh…
            </p>
            <p className="mt-1.5 text-[14px] text-muted">
              Đang xử lý ảnh đã chọn. Bạn sẽ kiểm tra lại danh sách trước khi thêm vào tủ bếp.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={handleResetScan} className="min-h-[44px] rounded-control border border-border-strong px-4 font-semibold text-ink">Hủy quét</button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="min-h-[44px] px-4 font-semibold text-primary">Chọn ảnh khác</button>
            </div>
          </div>
        )}

        {errorState && !isScanning && (
          <div
            role="alert"
            data-testid="vision-error-banner"
            data-error-code={errorState.code}
            className="mt-5 rounded-panel border border-danger-border bg-danger-soft p-5"
          >
            <h3 className="font-serif text-[19px] font-bold text-danger">
              Chưa thể đọc nguyên liệu từ ảnh này
            </h3>
            <p className="mt-1.5 max-w-[58ch] text-[14px] leading-relaxed text-ink">
              {errorState.message}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {errorState.canRetry && selectedFile && (
                <button
                  type="button"
                  data-testid="vision-retry-btn"
                  onClick={() => void runDetection(selectedFile)}
                  className="inline-flex min-h-[42px] items-center rounded-control-sm bg-primary px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-primary-hover"
                >
                  Thử lại
                </button>
              )}

              <button
                type="button"
                data-testid="fallback-manual-input-btn"
                onClick={handleManual}
                className="inline-flex min-h-[42px] items-center rounded-control-sm bg-ink px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-ink-hover"
              >
                Tự gõ tên nguyên liệu
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center px-3 py-2 text-[13.5px] font-semibold text-muted hover:text-ink hover:underline"
              >
                Chọn ảnh khác
              </button>
            </div>
          </div>
        )}

        {detectResult?.scan_id && <p className="mt-3 text-sm text-muted">Lịch sử lưu kết quả nhận diện ban đầu. Các chỉnh sửa bạn xác nhận tại đây được dùng cho lần tìm món này.</p>}
        {detectResult && previewUrl && !isScanning && (
          <div className="mt-6 grid grid-cols-1 items-start gap-6 md:grid-cols-12">
            <div className="md:sticky md:top-0 md:col-span-6">
              <BoundingBoxStage
                imageUrl={previewUrl}
                imageAlt={selectedFile?.name || 'Ảnh nguyên liệu'}
                detections={detectResult.detections}
                exifOrientation={exifOrientation}
                highlightedIngredientId={hoveredIngredientId}
                confirmedUncertainIds={checkedUncertainIds}
                relabelByOriginalId={relabelOverlayInfo}
              />

              <div className="mt-3 text-center">
                <button
                  type="button"
                  data-testid="vision-change-image-btn"
                  onClick={handleResetScan}
                  className="text-[13.5px] font-semibold text-primary hover:underline"
                >
                  Chọn ảnh khác
                </button>
              </div>
            </div>

            <div className="md:col-span-6">
              {!hasDetections ? (
                <div
                  data-testid="hitl-empty-detections"
                  className="rounded-panel border border-border bg-canvas p-5"
                >
                  <h3 className="font-serif text-[20px] font-bold text-ink">
                    Chưa nhìn rõ nguyên liệu trong ảnh
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">
                    Ảnh hơi tối, mờ hoặc nguyên liệu bị che khuất. Bạn có thể tự
                    gõ tên nguyên liệu vào ô tìm kiếm để tìm món ngay.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-testid="fallback-manual-input-btn"
                      onClick={handleManual}
                      className="inline-flex min-h-[42px] items-center rounded-control-sm bg-primary px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-primary-hover"
                    >
                      Tự gõ tên nguyên liệu
                    </button>
                    <button
                      type="button"
                      onClick={handleResetScan}
                      className="inline-flex min-h-[42px] items-center px-3 py-2 text-[13.5px] font-semibold text-muted hover:text-ink hover:underline"
                    >
                      Thử ảnh khác
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-[14px] text-muted">
                    Chọn những nguyên liệu bạn thấy đúng trong ảnh. Chỉ mục đã chọn được thêm vào tủ bếp.
                  </p>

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
                                  cand.name_vi
                                    .toLowerCase()
                                    .includes(relabelQuery)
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
                                <div className="flex items-center justify-between gap-2">
                                  <label
                                    htmlFor={`hitl-confirm-checkbox-${item.ingredient_id}`}
                                    className="grid min-h-[42px] min-w-0 flex-1 cursor-pointer grid-cols-[auto,minmax(0,1fr)] items-center gap-x-3 pr-20"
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
                                    <span className="block truncate text-[15px] font-medium text-ink">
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
                                </div>

                                <details className="group text-[13px] text-muted">
                                  <summary className="absolute right-0 top-2.5 flex min-h-[34px] cursor-pointer list-none items-center rounded-chip border border-border bg-canvas/80 px-2.5 text-[12.5px] font-semibold text-primary transition hover:border-primary hover:bg-primary-soft [&::-webkit-details-marker]:hidden">
                                    Sửa tên
                                  </summary>
                                  <div className="mt-2 space-y-2 rounded-control-sm bg-canvas/70 p-2.5">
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
                                        className="min-h-[38px] w-full rounded-chip border border-border-strong bg-surface px-3 text-[13px] text-ink placeholder:text-muted"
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
                                      className="min-h-[38px] w-full cursor-pointer rounded-chip border border-border-strong bg-surface px-3 py-1.5 text-[13.5px] font-medium text-ink"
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

                  <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface/95 pb-1 pt-3 backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={handleManual}
                      className="text-[13.5px] font-semibold text-muted hover:text-ink hover:underline"
                    >
                      Tự gõ thêm nguyên liệu
                    </button>

                    <button
                      type="button"
                      data-testid="hitl-apply-btn"
                      disabled={isScanning || resolvedConfirmedIngredients.length === 0}
                      onClick={handleApplyHitl}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-control bg-primary px-6 py-2 text-[14px] font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
                    >
                      Thêm vào tủ bếp ({resolvedConfirmedIngredients.length})
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(dialogNode, document.body);
  }
  return dialogNode;
};
