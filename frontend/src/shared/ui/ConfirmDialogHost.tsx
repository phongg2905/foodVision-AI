import React, { useEffect, useRef, useState } from 'react';
import {
  getPendingDiscardConfirm,
  isActiveConfirmDialogHost,
  PendingDiscardConfirm,
  registerConfirmDialogHost,
  resolvePendingDiscardConfirm,
  subscribeConfirmDialog,
} from '../utils/unsavedChangesGuard';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * Host hiển thị hộp thoại xác nhận bỏ thay đổi chưa lưu dùng chung toàn ứng dụng.
 * Tự chống trùng lặp: nếu nhiều nơi cùng gắn (App + standalone section), chỉ host đầu tiên hiển thị.
 */
export const ConfirmDialogHost: React.FC = () => {
  const hostIdRef = useRef<symbol>(Symbol('confirm-dialog-host'));
  const wasActiveRef = useRef<boolean>(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = hostIdRef.current;
    const unregisterHost = registerConfirmDialogHost(id);
    wasActiveRef.current = isActiveConfirmDialogHost(id);
    const unsubscribe = subscribeConfirmDialog(() => {
      const activeNow = isActiveConfirmDialogHost(id);
      if (activeNow || wasActiveRef.current) {
        wasActiveRef.current = activeNow;
        setTick((n) => n + 1);
      }
    });
    return () => {
      unsubscribe();
      unregisterHost();
    };
  }, []);

  if (!isActiveConfirmDialogHost(hostIdRef.current)) {
    return null;
  }

  const pending: PendingDiscardConfirm | null = getPendingDiscardConfirm();
  if (!pending) return null;

  return (
    <ConfirmDialog
      open
      title={pending.title}
      description={<p>{pending.message}</p>}
      confirmLabel={pending.confirmLabel}
      cancelLabel={pending.cancelLabel}
      confirmVariant="danger"
      testId="unsaved-changes-dialog"
      confirmTestId="unsaved-changes-confirm-btn"
      cancelTestId="unsaved-changes-cancel-btn"
      closeAriaLabel="Ở lại biểu mẫu và giữ thay đổi"
      onConfirm={() => resolvePendingDiscardConfirm(true)}
      onCancel={() => resolvePendingDiscardConfirm(false)}
    />
  );
};
