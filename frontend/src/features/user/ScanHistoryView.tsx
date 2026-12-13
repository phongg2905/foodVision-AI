import { useRequestScope } from '../../shared/utils/useRequestScope';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  deleteScanSession,
  getScanSessionDetail,
  listScanSessions,
} from '../../shared/api/userFeaturesApi';
import {
  Ingredient,
  ScanSessionDetail,
  ScanSessionSummary,
} from '../../shared/api/types';
import {
  PersonalSpaceLayout,
  PersonalTabKey,
} from '../../shared/components/PersonalSpaceLayout';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  InlineAlert,
} from '../../shared/ui';

export interface ScanHistoryViewProps {
  knownIngredients: Ingredient[];
  onReuseScanSession: (ingredients: Ingredient[], scanId: string) => void;
  onOpenKitchen: () => void;
  onOpenCamera?: () => void;
  onBackHome?: () => void;
  onSessionsCountChange?: (count: number) => void;
  favoritesCount?: number;
  onNavigateSpace?: (space: PersonalTabKey) => void;
}

function formatVietnameseDateTime(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return iso;
  }
}

export const ScanHistoryView: React.FC<ScanHistoryViewProps> = ({
  knownIngredients,
  onReuseScanSession,
  onOpenKitchen,
  onOpenCamera,
  onBackHome,
  onSessionsCountChange,
  favoritesCount,
  onNavigateSpace,
}) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { start } = useRequestScope(user?.id ?? 'guest');
  const detailTarget = useRef<string | null>(null);
  const detailPanelRef = useRef<HTMLDivElement | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ScanSessionSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] =
    useState<ScanSessionDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [pendingDeleteSession, setPendingDeleteSession] =
    useState<ScanSessionSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const ingredientById = new Map(
    knownIngredients.map((item) => [item.id, item] as const)
  );

  const handleOpenDetail = useCallback(async (scanId: string, scrollOnMobile = false) => {
    const request = start('detail');
    if (!request) return;
    detailTarget.current = scanId;
    setIsLoadingDetail(true);
    setDetailError(null);
    if (
      scrollOnMobile &&
      typeof window !== 'undefined' &&
      window.innerWidth < 1024
    ) {
      detailPanelRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      });
    }
    try {
      const detail = await getScanSessionDetail(scanId, request.signal);
      if (request.isCurrent()) setSelectedDetail(detail);
    } catch {
      if (request.isCurrent()) setDetailError('Chưa tải được chi tiết phiên quét. Bạn có thể thử lại; danh sách phiên vẫn được giữ.');
    } finally {
      if (request.isCurrent()) setIsLoadingDetail(false);
      request.finish();
    }
  }, [start]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setSessions([]);
      setTotal(0);
      setSelectedDetail(null);
      setErrorMessage(null);
      return;
    }

    let isCancelled = false;
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    listScanSessions(30, 0, controller.signal)
      .then((res) => {
        if (isCancelled || controller.signal.aborted) return;
        setSessions(res.items);
        setTotal(res.total);
        onSessionsCountChange?.(res.total);
        if (res.items.length > 0) {
          if (!detailTarget.current || !res.items.some((item) => item.id === detailTarget.current)) {
            void handleOpenDetail(res.items[0].id);
          }
        } else {
          detailTarget.current = null;
          setSelectedDetail(null);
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
            : 'Không thể tải lịch sử quét ảnh cá nhân.'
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
  }, [isAuthenticated, user?.id, retryTick, onSessionsCountChange, handleOpenDetail]);

  const handleConfirmCascadeDelete = async () => {
    if (!pendingDeleteSession) return;
    const request = start('delete', false);
    if (!request) return;
    setDeleteError(null);
    const targetId = pendingDeleteSession.id;
    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await deleteScanSession(targetId, request.signal);
      if (!request.isCurrent()) return;
      const remaining = sessions.filter((item) => item.id !== targetId);
      const nextTotal = Math.max(0, total - 1);
      setSessions(remaining);
      setTotal(nextTotal);
      onSessionsCountChange?.(nextTotal);
      if (selectedDetail?.id === targetId) {
        if (remaining[0]) {
          void handleOpenDetail(remaining[0].id);
        } else {
          setSelectedDetail(null);
        }
      }
      setPendingDeleteSession(null);
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Không thể xóa phiên quét lúc này. Vui lòng thử lại.'
      );
    } finally {
      if (request.isCurrent()) setIsDeleting(false);
      request.finish();
    }
  };

  const handleReuseSession = (detail: ScanSessionDetail) => {
    const resolved: Ingredient[] = [];
    const seen = new Set<string>();

    const candidateIds =
      detail.confirmed_ingredient_ids.length > 0
        ? detail.confirmed_ingredient_ids
        : detail.detections
            .map((det) => det.ingredient_id)
            .filter((id): id is string => Boolean(id));

    for (const id of candidateIds) {
      if (seen.has(id)) continue;
      const found = ingredientById.get(id);
      if (found && found.category !== 'pantry') {
        seen.add(found.id);
        resolved.push(found);
      } else {
        const detName = detail.detections.find(
          (d) => d.ingredient_id === id
        )?.ingredient_name;
        seen.add(id);
        resolved.push({
          id,
          slug: id,
          name_vi: detName || `Nguyên liệu (${id.slice(0, 6)})`,
          category: 'other',
          is_active: true,
        });
      }
    }

    onReuseScanSession(resolved, detail.id);
  };

  if (!isAuthenticated) {
    return (
      <section data-testid="scan-history-guest-prompt" className="py-10">
        <EmptyState
          icon={<Camera className="h-6 w-6" aria-hidden="true" />}
          title="Lịch sử quét nguyên liệu"
          description="Danh sách nguyên liệu từ ảnh quét chỉ được lưu khi bạn đăng nhập và bật tùy chọn lưu; hệ thống không lưu ảnh gốc của bạn."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                data-testid="history-open-auth-btn"
                onClick={() => openAuthModal('signin')}
              >
                Đăng nhập tài khoản
              </Button>
              <Button variant="outline" onClick={onOpenKitchen}>
                Quét ảnh không lưu lịch sử
              </Button>
            </div>
          }
        />
      </section>
    );
  }

  const cascadeDialogNode = (
    <ConfirmDialog
      open={Boolean(pendingDeleteSession)}
      title="Xác nhận xóa phiên quét ảnh?"
      testId="cascade-delete-scan-dialog"
      descriptionTestId="cascade-delete-warning-copy"
      cancelTestId="cancel-delete-scan-btn"
      confirmTestId="confirm-delete-scan-btn"
      closeAriaLabel="Đóng hộp thoại xác nhận xóa"
      cancelLabel="Hủy bỏ"
      confirmLabel="Xác nhận xóa vĩnh viễn"
      loadingLabel="Đang xóa..."
      confirmVariant="danger"
      isLoading={isDeleting}
      errorMessage={deleteError}
      onCancel={() => setPendingDeleteSession(null)}
      onConfirm={() => void handleConfirmCascadeDelete()}
      description={
        pendingDeleteSession ? (
          <p>
            Khi xóa phiên quét lúc{' '}
            <strong className="font-semibold text-ink tabular-nums">
              {formatVietnameseDateTime(pendingDeleteSession.created_at)}
            </strong>
            , toàn bộ{' '}
            <strong className="font-semibold text-danger">
              đánh giá công thức đã gửi gắn với phiên quét này cũng sẽ bị xóa
              vĩnh viễn
            </strong>
            . Các đánh giá công thức độc lập ngoài phiên quét vẫn được giữ nguyên.
          </p>
        ) : null
      }
    />
  );

  return (
    <section data-testid="scan-history-view">
      <PersonalSpaceLayout
        activeSpace="history"
        title="Lịch sử quét nguyên liệu"
        description={
          total > 0
            ? `Đang lưu ${total} phiên nhận diện nguyên liệu để bạn tra cứu hoặc dùng lại nhanh.`
            : 'Xem và sử dụng lại danh sách nguyên liệu từ những lần quét bạn đã chọn lưu.'
        }
        favoritesCount={favoritesCount}
        onNavigateSpace={onNavigateSpace}
        onBackHome={onBackHome}
        headerAction={
          <Button
            variant="primary"
            size="md"
            leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
            onClick={onOpenCamera ?? onOpenKitchen}
          >
            Quét ảnh nguyên liệu mới
          </Button>
        }
      >
        {/* Một thông báo quyền riêng tư duy nhất, dễ hiểu, không dùng thuật ngữ kỹ thuật */}
        <div className="flex items-center gap-2.5 rounded-control border border-border bg-surface px-4 py-3 text-[13.5px] text-muted">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-olive"
            aria-hidden="true"
          />
          <span>
            Chỉ lưu danh sách tên nguyên liệu khi bạn bật tùy chọn lưu lúc quét
            ảnh — hệ thống tuyệt đối không lưu ảnh gốc của bạn.
          </span>
        </div>

        {isLoading && sessions.length > 0 && <p role="status" className="text-sm text-muted">Đang cập nhật lịch sử quét…</p>}
        {detailError && (
          <InlineAlert tone="danger" action={<Button size="sm" variant="outline" onClick={() => { if (detailTarget.current) void handleOpenDetail(detailTarget.current); }}>Thử lại chi tiết phiên quét</Button>}>{detailError}</InlineAlert>
        )}
        {errorMessage && (
          <InlineAlert
            tone="danger"
            data-testid="scan-history-error"
            action={
              <Button
                size="sm"
                variant="danger"
                onClick={() => setRetryTick((n) => n + 1)}
              >
                Thử lại
              </Button>
            }
          >
            {errorMessage}
          </InlineAlert>
        )}

        {isLoading && sessions.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-60 animate-pulse rounded-card bg-skeleton lg:col-span-5" />
            <div className="h-60 animate-pulse rounded-card bg-skeleton lg:col-span-7" />
          </div>
        ) : errorMessage && sessions.length === 0 ? null : sessions.length ===
          0 ? (
          <EmptyState
            data-testid="scan-history-empty"
            icon={<Camera className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có phiên quét nào được lưu"
            description="Bấm “Quét ảnh nguyên liệu mới” và tích chọn lưu vào lịch sử nếu bạn muốn giữ lại danh sách nguyên liệu cho những lần nấu sau."
            action={
              <Button
                variant="primary"
                leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
                onClick={onOpenCamera ?? onOpenKitchen}
              >
                Quét ảnh nguyên liệu mới
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Cột trái: Danh sách phiên quét */}
            <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card lg:col-span-5">
              <div className="border-b border-border bg-canvas px-5 py-3.5">
                <h2 className="text-[14px] font-bold text-ink">
                  Phiên đã lưu ({sessions.length})
                </h2>
              </div>

              <div className="divide-y divide-border">
                {sessions.map((session) => {
                  const isSelected = selectedDetail?.id === session.id;
                  return (
                    <div
                      key={session.id}
                      data-testid={`scan-session-row-${session.id}`}
                      className={`flex items-center justify-between gap-3 px-5 py-4 transition ${
                        isSelected ? 'bg-primary-soft/70' : 'hover:bg-canvas'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[14.5px] font-bold text-ink tabular-nums">
                          {formatVietnameseDateTime(session.created_at)}
                        </p>
                        <p className="truncate text-[12.5px] text-muted tabular-nums">
                          {session.ingredients_count} nguyên liệu đã xác nhận
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant={isSelected ? 'primary' : 'outline'}
                          size="sm"
                          data-testid={`inspect-scan-btn-${session.id}`}
                          leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => void handleOpenDetail(session.id, true)}
                          className="rounded-chip px-3 py-1 text-[12.5px]"
                        >
                          Chi tiết
                        </Button>

                        <button
                          type="button"
                          data-testid={`delete-scan-session-btn-${session.id}`}
                          aria-label={`Xóa phiên quét lúc ${formatVietnameseDateTime(session.created_at)}`}
                          onClick={() => { setDeleteError(null); setPendingDeleteSession(session); }}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-chip text-muted transition hover:bg-danger-soft hover:text-danger sm:h-[38px] sm:w-[38px]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cột phải: Chi tiết phiên quét */}
            <div
              ref={detailPanelRef}
              className="rounded-card border border-border bg-surface p-6 shadow-card lg:col-span-7"
            >
              {isLoadingDetail ? (
                <div className="space-y-4 py-4">
                  <div className="h-7 w-48 animate-pulse rounded-chip bg-skeleton" />
                  <div className="h-24 w-full animate-pulse rounded-control-sm bg-warm" />
                </div>
              ) : selectedDetail ? (
                <div
                  data-testid="scan-session-detail-panel"
                  className="space-y-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <h2 className="font-serif text-[22px] font-bold text-ink">
                        Kết quả lần quét
                      </h2>
                      <p className="mt-0.5 text-[13px] text-muted tabular-nums">
                        Thời điểm quét:{' '}
                        {formatVietnameseDateTime(selectedDetail.created_at)}
                      </p>
                    </div>
                    <span
                      title={selectedDetail.model_version}
                      className="rounded-chip bg-olive-soft px-3 py-1 text-[12px] font-semibold text-olive-strong"
                    >
                      Nhận diện tự động
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[14px] font-bold text-ink">
                      Nguyên liệu đã xác nhận (
                      {selectedDetail.confirmed_ingredient_ids.length})
                    </h3>

                    {selectedDetail.confirmed_ingredient_ids.length === 0 ? (
                      <p className="mt-2 text-[13.5px] text-muted">
                        Lần quét này chưa chốt nguyên liệu xác nhận nào.
                      </p>
                    ) : (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {selectedDetail.confirmed_ingredient_ids.map((id) => {
                          const ing = ingredientById.get(id);
                          const fallbackName = selectedDetail.detections.find(
                            (d) => d.ingredient_id === id
                          )?.ingredient_name;
                          return (
                            <span
                              key={id}
                              className="rounded-chip border border-olive-hover bg-olive-soft px-3 py-1 text-[13px] font-semibold text-olive-deep"
                            >
                              {ing?.name_vi ||
                                fallbackName ||
                                `Nguyên liệu (${id.slice(0, 6)})`}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-border pt-4">
                    <h3 className="text-[14px] font-bold text-ink">
                      Nguyên liệu nhận diện trên ảnh (
                      {selectedDetail.detections.length})
                    </h3>
                    {selectedDetail.detections.length === 0 ? (
                      <p className="mt-2 text-[13.5px] text-muted">
                        Không có chi tiết vùng nhận diện cho lần quét này.
                      </p>
                    ) : (
                      <ul className="mt-2.5 divide-y divide-border text-[14px]">
                        {selectedDetail.detections.map((det, idx) => {
                          const pct = Math.round(det.confidence * 100);
                          return (
                            <li
                              key={`${det.class_index}-${idx}`}
                              className="flex items-center justify-between gap-4 py-2.5 tabular-nums"
                            >
                              <span className="font-medium text-ink">
                                {det.ingredient_name || det.class_name}
                              </span>
                              <span className="rounded-[6px] bg-canvas px-2.5 py-0.5 text-[12.5px] font-semibold text-primary">
                                Độ tin cậy {pct}%
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  <div className="border-t border-border pt-4">
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full"
                      data-testid="reuse-scan-session-btn"
                      leftIcon={
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      }
                      onClick={() => handleReuseSession(selectedDetail)}
                    >
                      Dùng các nguyên liệu này để gợi ý món
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </PersonalSpaceLayout>

      {cascadeDialogNode}
    </section>
  );
};
