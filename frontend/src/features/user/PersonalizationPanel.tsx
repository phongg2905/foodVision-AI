import { useEffect, useState } from 'react';
import { getPersonalizationState, resetPersonalizationState, seedDemoPersonalization } from '../../shared/api/userFeaturesApi';
import { PersonalizationStateView } from '../../shared/api/types';
import { Button, ConfirmDialog, InlineAlert } from '../../shared/ui';
import { useRequestScope } from '../../shared/utils/useRequestScope';

export function PersonalizationPanel({ ownerId, allowDemo }: { ownerId: string; allowDemo?: boolean }) {
  const { start } = useRequestScope(ownerId);
  const [state, setState] = useState<PersonalizationStateView | null>(null);
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState<'reset' | 'demo' | null>(null);
  const [confirmation, setConfirmation] = useState<'reset' | 'demo' | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const request = start('personalization');
    if (!request) return;
    setError(false);
    setIsLoading(true);
    void getPersonalizationState(request.signal)
      .then((result) => { if (request.isCurrent()) setState(result); })
      .catch(() => { if (request.isCurrent()) setError(true); })
      .finally(() => {
        if (request.isCurrent()) setIsLoading(false);
        request.finish();
      });
  }, [ownerId, retry, start]);

  const confirmAction = async (action: 'reset' | 'demo') => {
    const request = start('personalization-write', false);
    if (!request) return;
    setConfirmation(null);
    setPending(action);
    setNotice('');
    setError(false);
    try {
      if (action === 'reset') {
        const next = await resetPersonalizationState(request.signal);
        if (request.isCurrent()) {
          setState(next);
          setNotice('Đã đặt lại dữ liệu học khẩu vị.');
        }
      } else {
        await seedDemoPersonalization(request.signal);
        if (request.isCurrent()) setNotice('Đã nạp dữ liệu cho các tài khoản mẫu.');
      }
    } catch {
      if (request.isCurrent()) setError(true);
    } finally {
      if (request.isCurrent()) setPending(null);
      request.finish();
    }
  };

  return (
    <section data-testid="lr-personalization-panel" className="rounded-card border border-border bg-surface p-5">
      <h2 className="font-serif text-xl font-bold text-ink">Cá nhân hóa gợi ý món</h2>
      {isLoading && <p role="status" className="mt-2 text-sm text-muted">Đang tải trạng thái cá nhân hóa…</p>}
      {error && (
        <InlineAlert tone="danger" className="mt-2" action={<Button size="sm" onClick={() => setRetry((n) => n + 1)}>Tải lại</Button>}>
          Chưa thể đồng bộ trạng thái cá nhân hóa.
        </InlineAlert>
      )}
      {state && (
        <>
          <p className="mt-2 text-sm text-muted">
            Tín hiệu đã học: {state.feedback_count} · Mức điều chỉnh gợi ý: {(state.effective_lambda * 100).toFixed(1)}%
          </p>
          {state.is_cold_start && <p className="text-sm text-muted">Cần thêm đánh giá để điều chỉnh gợi ý theo khẩu vị.</p>}
          {Object.keys(state.theta_by_feature ?? {}).length > 0 && (
            <details className="mt-2 text-sm text-muted">
              <summary>Chi tiết tín hiệu khẩu vị</summary>
              <ul>
                {Object.entries(state.theta_by_feature ?? {}).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5).map(([name, value]) => (
                  <li key={name}>{name}: {value.toFixed(3)}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button data-testid="reset-lr-btn" type="button" variant="outline" disabled={pending !== null || isLoading} onClick={() => setConfirmation('reset')}>
              Đặt lại dữ liệu học khẩu vị
            </Button>
            {allowDemo && (
              <Button data-testid="seed-demo-lr-btn" type="button" variant="outline" disabled={pending !== null || isLoading} onClick={() => setConfirmation('demo')}>
                Nạp dữ liệu demo
              </Button>
            )}
          </div>
        </>
      )}
      {notice && <p role="status" className="mt-2 text-sm text-olive-deep">{notice}</p>}
      <ConfirmDialog
        open={confirmation !== null}
        title={confirmation === 'demo' ? 'Nạp dữ liệu demo?' : 'Đặt lại dữ liệu học khẩu vị?'}
        description={confirmation === 'demo' ? 'Dữ liệu học hiện có của hai tài khoản mẫu sẽ được thay thế.' : 'Gợi ý sẽ bắt đầu học lại từ các đánh giá tiếp theo.'}
        confirmLabel={confirmation === 'demo' ? 'Nạp dữ liệu' : 'Đặt lại'}
        onConfirm={() => { if (confirmation) void confirmAction(confirmation); }}
        onCancel={() => setConfirmation(null)}
      />
    </section>
  );
}
