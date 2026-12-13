import { useRequestScope } from '../../shared/utils/useRequestScope';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Copy, RefreshCw } from 'lucide-react';
import { listAdminAuditLogs } from '../../shared/api/adminApi';
import { AuditLog } from '../../shared/api/types';
import {
  AdminHeaderStatus,
  AdminLoadErrorBar,
  AdminPaginationBar,
} from './AdminCmsPrimitives';

const AUDIT_PAGE_SIZE = 50;

const ENTITY_TYPE_LABELS: Record<string, string> = {
  recipes: 'Công thức',
  ingredients: 'Nguyên liệu',
  nutrition_tags: 'Nhãn dinh dưỡng',
  ai_models: 'Mô hình AI',
  ai_labels: 'Nhãn lớp AI',
};

const ACTION_LABELS: Record<string, string> = {
  CREATE_RECIPE: 'Tạo công thức nháp',
  UPDATE_RECIPE: 'Cập nhật công thức',
  SET_RECIPE_STATUS_PUBLISHED: 'Xuất bản công thức',
  SET_RECIPE_STATUS_ARCHIVED: 'Lưu trữ công thức',
  SET_RECIPE_STATUS_DRAFT: 'Chuyển công thức về bản nháp',
  CREATE_INGREDIENT: 'Thêm nguyên liệu mới',
  UPDATE_INGREDIENT: 'Cập nhật nguyên liệu',
  SET_INGREDIENT_NUTRITION_TAGS: 'Gán nhãn dinh dưỡng cho nguyên liệu',
  CREATE_NUTRITION_TAG: 'Tạo nhãn dinh dưỡng',
  UPDATE_NUTRITION_TAG: 'Cập nhật nhãn dinh dưỡng',
  REGISTER_AI_MODEL: 'Đăng ký mô hình AI mới',
  SET_AI_MODEL_STATUS_ACTIVE: 'Kích hoạt mô hình AI',
  SET_AI_MODEL_STATUS_ARCHIVED: 'Lưu trữ mô hình AI',
  CREATE_AI_LABEL: 'Thêm ánh xạ nhãn lớp AI',
  UPDATE_AI_LABEL: 'Đổi ánh xạ nhãn lớp AI',
};

export interface AdminAuditLogsSectionProps {
  refreshSignal?: number;
}

function formatAuditTime(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(dt);
  } catch {
    return iso;
  }
}

export const AdminAuditLogsSection: React.FC<AdminAuditLogsSectionProps> = ({
  refreshSignal = 0,
}) => {
  const { start, pending } = useRequestScope();
  const [loadError, setLoadError] = useState(false);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [pageOffset, setPageOffset] = useState(0);
  const [entityFilter, setEntityFilter] = useState<string>('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLogs = useCallback(
    async (nextOffset: number = pageOffset) => {
      const request = start('read', true);
      if (!request) return;
      setLoadError(false);
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await listAdminAuditLogs(
          AUDIT_PAGE_SIZE,
          nextOffset,
          request.signal
        );
        if (!request.isCurrent()) return;
        setLogs(res.items);
        setTotal(res.total);
      } catch (err: unknown) {
        if (!request.isCurrent()) return;
        setLoadError(true);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Không thể tải nhật ký kiểm toán quản trị.'
        );
      } finally {
        if (request.isCurrent()) {
          setIsLoading(false);
        }

        request.finish();
      }
    },
    [start, pageOffset]
  );

  useEffect(() => {
    void loadLogs(pageOffset);
  }, [loadLogs, pageOffset, refreshSignal]);

  const handleCopyId = async (key: string, value: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard API không khả dụng trong môi trường không bảo mật -> giữ mở chi tiết để chọn thủ công
    }
  };

  const filteredLogs = useMemo(() => {
    if (entityFilter === 'all') return logs;
    return logs.filter((l) => l.entity_type === entityFilter);
  }, [logs, entityFilter]);

  return (
    <div data-testid="admin-audit-logs-section" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold tracking-tight text-cms-ink tabular-nums">
              Nhật ký Kiểm toán ({total})
            </h1>
            <AdminHeaderStatus
              isWriting={pending.has('write')}
              isLoading={isLoading}
            />
          </div>
          <p className="mt-1 text-[13.5px] text-cms-body">
            Lịch sử toàn bộ thao tác biên tập quản trị (tự động lược bỏ khóa bí
            mật và token xác thực).
          </p>
        </div>

        <button
          type="button"
          data-testid="admin-refresh-audit-btn"
          onClick={() => void loadLogs(pageOffset)}
          disabled={isLoading}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm border border-cms-control-border bg-cms-surface px-4 py-2 text-[13px] font-semibold text-cms-ink hover:border-cms-ink disabled:opacity-50 sm:min-h-[40px]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Làm mới nhật ký</span>
        </button>
      </div>

      {loadError && (
        <AdminLoadErrorBar
          hasStaleData={logs.length > 0}
          disabled={isLoading}
          onRetry={() => void loadLogs(pageOffset)}
        />
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-control-sm border border-cms-danger-border bg-cms-danger-soft px-4 py-3 text-[13.5px] text-cms-danger"
        >
          {errorMessage}
        </div>
      )}

      <div className="overflow-hidden rounded-panel border border-cms-border bg-cms-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-cms-divider bg-cms-subtle px-4 py-3">
          {[
            { id: 'all', label: 'Tất cả đối tượng' },
            { id: 'recipes', label: 'Công thức' },
            { id: 'ingredients', label: 'Nguyên liệu' },
            { id: 'nutrition_tags', label: 'Nhãn dinh dưỡng' },
            { id: 'ai_models', label: 'Mô hình AI' },
            { id: 'ai_labels', label: 'Nhãn lớp AI' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setEntityFilter(f.id)}
              className={`min-h-[44px] rounded-chip px-3 py-1 text-[12px] font-semibold transition sm:min-h-[34px] ${entityFilter === f.id
                ? 'bg-cms-ink text-cms-surface'
                : 'text-cms-body hover:bg-cms-chip'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loadError && logs.length === 0 ? null : isLoading && logs.length === 0 ? (
          <div className="p-6">
            <div className="h-28 animate-pulse rounded-control-sm bg-cms-chip" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <p className="py-12 text-center text-[13.5px] text-cms-muted">
            Chưa có bản ghi kiểm toán nào khớp bộ lọc hiện tại.
          </p>
        ) : (
          <div role="region" aria-label="Bảng dữ liệu — cuộn ngang để xem đầy đủ" tabIndex={0} className="fv-table-scroll overflow-x-auto">
            <table
              data-testid="admin-audit-table"
              className="w-full border-collapse text-left text-[13px] tabular-nums"
            >
              <thead>
                <tr className="border-b border-cms-divider text-[12px] font-semibold text-cms-muted">
                  <th className="px-4 py-3">Thời điểm</th>
                  <th className="px-4 py-3">Hành động</th>
                  <th className="px-4 py-3">Phân hệ</th>
                  <th className="px-4 py-3">Mã thực thể</th>
                  <th className="px-4 py-3">Quản trị viên</th>
                  <th className="px-4 py-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cms-divider">
                {filteredLogs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  const entityCopyKey = `entity-${log.id}`;
                  const actorCopyKey = `actor-${log.id}`;
                  const friendlyAction = ACTION_LABELS[log.action];
                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        data-testid={`audit-row-${log.id}`}
                        className="hover:bg-cms-subtle/60"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-cms-body">
                          {formatAuditTime(log.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="block font-semibold text-cms-ink">
                            {friendlyAction ?? log.action}
                          </span>
                          {friendlyAction && (
                            <span className="text-[12px] text-cms-muted">
                              {log.action}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="rounded-full bg-cms-chip px-2.5 py-0.5 text-[12px] font-semibold text-cms-body-strong">
                            {ENTITY_TYPE_LABELS[log.entity_type] ?? log.entity_type}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            title={`Sao chép mã thực thể: ${log.entity_id}`}
                            aria-label={`Sao chép mã thực thể ${log.entity_id}`}
                            onClick={() =>
                              void handleCopyId(entityCopyKey, log.entity_id)
                            }
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-chip px-2 text-[12px] text-cms-muted hover:bg-cms-chip hover:text-cms-ink sm:min-h-[30px]"
                          >
                            <span className="font-mono">
                              {log.entity_id.slice(0, 12)}…
                            </span>
                            {copiedKey === entityCopyKey ? (
                              <Check className="h-3.5 w-3.5 text-cms-primary" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            title={`Sao chép mã quản trị viên: ${log.actor_id}`}
                            aria-label={`Sao chép mã quản trị viên ${log.actor_id}`}
                            onClick={() =>
                              void handleCopyId(actorCopyKey, log.actor_id)
                            }
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-chip px-2 text-[12px] text-cms-muted hover:bg-cms-chip hover:text-cms-ink sm:min-h-[30px]"
                          >
                            <span className="font-mono">
                              {log.actor_id.slice(0, 12)}…
                            </span>
                            {copiedKey === actorCopyKey ? (
                              <Check className="h-3.5 w-3.5 text-cms-primary" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedLogId((prev) =>
                                prev === log.id ? null : log.id
                              )
                            }
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-cms-input-border bg-cms-input px-2.5 text-[12px] font-semibold text-cms-ink hover:border-cms-ink sm:min-h-[30px]"
                          >
                            <span>{isExpanded ? 'Thu gọn' : 'Chi tiết'}</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-cms-subtle/80">
                          <td colSpan={6} className="px-4 py-3">
                            <dl className="grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-3">
                              <div>
                                <dt className="font-semibold text-cms-muted">
                                  Mã bản ghi đầy đủ
                                </dt>
                                <dd className="mt-0.5 break-all font-mono text-cms-ink">
                                  {log.id}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-cms-muted">
                                  Mã thực thể đầy đủ
                                </dt>
                                <dd className="mt-0.5 break-all font-mono text-cms-ink">
                                  {log.entity_id}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-cms-muted">
                                  Mã quản trị viên đầy đủ
                                </dt>
                                <dd className="mt-0.5 break-all font-mono text-cms-ink">
                                  {log.actor_id}
                                </dd>
                              </div>
                            </dl>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <AdminPaginationBar
          total={total}
          limit={AUDIT_PAGE_SIZE}
          offset={pageOffset}
          disabled={isLoading}
          onPageChange={setPageOffset}
          testIdPrefix="admin-audit-pagination"
        />
      </div>
    </div>
  );
};
