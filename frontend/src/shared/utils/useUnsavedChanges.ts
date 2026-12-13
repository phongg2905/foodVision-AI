import { useCallback, useEffect, useRef } from 'react';
import {
  confirmDiscardDialog,
  registerUnsavedGuard,
} from './unsavedChangesGuard';

const DEFAULT_UNSAVED_MESSAGE =
  'Bạn có thay đổi chưa lưu. Rời biểu mẫu mà chưa lưu?';

/**
 * Bảo vệ bản nháp biểu mẫu đang chỉnh sửa:
 * - Giữ nguyên trạng thái biểu mẫu khi người dùng hủy rời trang.
 * - Dùng hộp thoại xác nhận trong ứng dụng (ConfirmDialog) thay vì window.confirm().
 */
export function useUnsavedChanges(
  key: string | null,
  signature: string,
  busy = false,
  initialSignature?: string,
  message: string = DEFAULT_UNSAVED_MESSAGE
) {
  const guardIdRef = useRef<symbol>(Symbol('unsaved-guard'));
  const baseline = useRef({ key, signature: initialSignature ?? signature });
  if (baseline.current.key !== key) {
    baseline.current = { key, signature: initialSignature ?? signature };
  }
  const dirty = key !== null && signature !== baseline.current.signature;
  const latest = useRef({ dirty, busy, message });
  latest.current = { dirty, busy, message };

  const requestDiscard = useCallback((onConfirm: () => void) => {
    if (latest.current.busy) return;
    if (!latest.current.dirty) {
      onConfirm();
      return;
    }
    void confirmDiscardDialog({ message: latest.current.message }).then(
      (confirmed) => {
        if (confirmed) onConfirm();
      }
    );
  }, []);

  useEffect(() => {
    if (!dirty && !busy) return;
    const unregisterGuard = registerUnsavedGuard({
      id: guardIdRef.current,
      isDirty: () => latest.current.dirty,
      isBusy: () => latest.current.busy,
      message: latest.current.message,
    });
    const navigate = (event: Event) => {
      if (latest.current.busy || latest.current.dirty) {
        event.preventDefault();
      }
    };
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('foodvision:before-navigate', navigate);
    window.addEventListener('beforeunload', unload);
    return () => {
      unregisterGuard();
      window.removeEventListener('foodvision:before-navigate', navigate);
      window.removeEventListener('beforeunload', unload);
    };
  }, [dirty, busy]);

  return {
    requestDiscard,
    dirty,
    markSaved: (nextSignature: string) => {
      baseline.current = { key, signature: nextSignature };
    },
  };
}
