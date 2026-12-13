import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRequestScope } from '../shared/utils/useRequestScope';
import { NewtasteAuthSurface } from '../features/auth/NewtasteAuthSurface';
import { ScanHistoryView } from '../features/user/ScanHistoryView';
import { AdminNutritionTagsSection } from '../features/admin/AdminNutritionTagsSection';
import * as userApi from '../shared/api/userFeaturesApi';
import * as adminApi from '../shared/api/adminApi';
import { ScanSessionDetail } from '../shared/api/types';

const auth = vi.hoisted(() => ({
  user: { id: 'a', displayName: 'A', email: 'a@example.com' },
  isAuthenticated: true, isDevTokenAvailable: false,
  openAuthModal: vi.fn(), signInWithPassword: vi.fn(),
  signUpWithPassword: vi.fn(), requestPasswordReset: vi.fn(), signInWithDevPreset: vi.fn(),
}));
vi.mock('../features/auth/AuthContext', () => ({ useAuth: () => auth, DEV_PROFILE_PRESETS: [] }));

afterEach(() => vi.restoreAllMocks());

describe('Async operation boundaries', () => {
  it('supersedes reads, locks writes and releases them explicitly', () => {
    const { result, unmount } = renderHook(() => useRequestScope());
    let first!: NonNullable<ReturnType<typeof result.current.start>>;
    let latest!: typeof first;
    act(() => { first = result.current.start('read')!; latest = result.current.start('read')!; });
    expect(first.signal.aborted).toBe(true);
    expect(latest.isCurrent()).toBe(true);
    act(() => { result.current.start('write', false); });
    act(() => { expect(result.current.start('write', false)).toBeNull(); latest.finish(); });
    expect(result.current.pending.has('read')).toBe(false);
    unmount();
    expect(latest.isCurrent()).toBe(false);
  });

  it('keeps authentication input and re-enables submit after a rejected network request', async () => {
    auth.signInWithPassword.mockRejectedValueOnce(new Error('offline'));
    render(<NewtasteAuthSurface />);
    fireEvent.change(screen.getByTestId('auth-email-input'), { target: { value: 'a@example.com' } });
    fireEvent.change(screen.getByTestId('auth-password-input'), { target: { value: 'example123' } });
    fireEvent.submit(screen.getByTestId('auth-submit-btn').closest('form')!);
    await screen.findByText(/Chưa kết nối được dịch vụ tài khoản/);
    expect(screen.getByTestId('auth-email-input')).toHaveValue('a@example.com');
    expect(screen.getByTestId('auth-submit-btn')).not.toBeDisabled();
  });

  it('ignores a slow scan detail after the user has selected another session', async () => {
    const base = { model_version: 'v1', created_at: '2026-12-04T12:00:00Z', ingredients_count: 0 };
    vi.spyOn(userApi, 'listScanSessions').mockResolvedValue({ items: [{ ...base, id: 'one' }, { ...base, id: 'two' }], total: 2, limit: 30, offset: 0 });
    let resolveOld!: (detail: ScanSessionDetail) => void;
    const old = new Promise<ScanSessionDetail>((resolve) => { resolveOld = resolve; });
    const details = vi.spyOn(userApi, 'getScanSessionDetail').mockImplementation((id) => id === 'one' ? old : Promise.resolve({ ...base, id: 'two', model_version: 'v2', detections: [], confirmed_ingredient_ids: [] }));
    render(<ScanHistoryView knownIngredients={[]} onReuseScanSession={vi.fn()} onOpenKitchen={vi.fn()} />);
    await screen.findByTestId('inspect-scan-btn-two');
    fireEvent.click(screen.getByTestId('inspect-scan-btn-two'));
    await screen.findByTestId('scan-session-detail-panel');
    expect(within(screen.getByTestId('scan-session-detail-panel')).getByTitle('v2')).toBeInTheDocument();
    await act(async () => resolveOld({ ...base, id: 'one', detections: [], confirmed_ingredient_ids: [] }));
    expect(within(screen.getByTestId('scan-session-detail-panel')).getByTitle('v2')).toBeInTheDocument();
    expect(details.mock.calls[0][1]?.aborted).toBe(true);
  });

  it('does not mistake a failed CMS list for an empty list and offers a read-only retry', async () => {
    const list = vi.spyOn(adminApi, 'listAdminNutritionTags').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
    render(<AdminNutritionTagsSection />);
    const retry = await screen.findByRole('button', { name: 'Thử tải lại dữ liệu' });
    expect(screen.getByTestId('admin-nutrition-tags-section')).toHaveTextContent('offline');
    fireEvent.click(retry);
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Thử tải lại dữ liệu' })).not.toBeInTheDocument());
    expect(screen.queryByText('offline')).not.toBeInTheDocument();
  });

  it('shows a failed scan deletion inside its confirmation dialog and keeps the session', async () => {
    const session = { id: 'one', model_version: 'v1', created_at: '2026-12-04T12:00:00Z', ingredients_count: 0 };
    vi.spyOn(userApi, 'listScanSessions').mockResolvedValue({ items: [session], total: 1, limit: 30, offset: 0 });
    vi.spyOn(userApi, 'getScanSessionDetail').mockResolvedValue({ ...session, detections: [], confirmed_ingredient_ids: [] });
    vi.spyOn(userApi, 'deleteScanSession').mockRejectedValue(new Error('Không thể xóa do mất kết nối.'));
    render(<ScanHistoryView knownIngredients={[]} onReuseScanSession={vi.fn()} onOpenKitchen={vi.fn()} />);
    fireEvent.click(await screen.findByTestId('delete-scan-session-btn-one'));
    fireEvent.click(screen.getByTestId('confirm-delete-scan-btn'));
    const dialog = screen.getByTestId('cascade-delete-scan-dialog');
    await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('mất kết nối'));
    expect(screen.getByTestId('scan-session-row-one')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-delete-scan-btn')).not.toBeDisabled();
  });
});
