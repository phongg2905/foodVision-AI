import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useManagedDialog } from '../utils/useManagedDialog';
import { Button, InlineAlert } from './index';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'danger' | 'primary';
  isLoading?: boolean;
  loadingLabel?: string;
  errorMessage?: string | null;
  testId?: string;
  confirmTestId?: string;
  cancelTestId?: string;
  descriptionTestId?: string;
  closeAriaLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy bỏ',
  confirmVariant = 'danger',
  isLoading = false,
  loadingLabel,
  errorMessage = null,
  testId = 'confirm-dialog',
  confirmTestId,
  cancelTestId,
  descriptionTestId,
  closeAriaLabel = 'Đóng hộp thoại xác nhận',
  onConfirm,
  onCancel,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useManagedDialog(open, () => {
    if (!isLoading) onCancel();
  });

  if (!open) return null;

  const dialogNode = (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      data-testid={testId}
      className="fv-dialog-overlay fixed inset-0 z-modal flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
    >
      <div className="fv-dialog-panel relative w-full max-w-md rounded-card border border-border bg-surface p-6 text-ink shadow-popover">
        <button
          type="button"
          aria-label={closeAriaLabel}
          disabled={isLoading}
          onClick={onCancel}
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-chip text-muted transition hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 sm:right-4 sm:top-4 sm:h-9 sm:w-9"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2.5 pr-8 text-danger">
          <AlertTriangle
            className={`h-5 w-5 shrink-0 ${confirmVariant === 'danger' ? 'text-danger' : 'text-primary'}`}
            aria-hidden="true"
          />
          <h2
            id={titleId}
            className="font-serif text-[22px] font-bold leading-snug text-ink"
          >
            {title}
          </h2>
        </div>

        <div
          id={descriptionId}
          data-testid={descriptionTestId}
          className="mt-3 text-[14px] leading-relaxed text-muted"
        >
          {description}
        </div>

        {errorMessage && (
          <InlineAlert tone="danger" className="mt-4">
            {errorMessage}
          </InlineAlert>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <Button
            variant="outline"
            size="sm"
            data-testid={cancelTestId}
            disabled={isLoading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            size="sm"
            data-testid={confirmTestId}
            disabled={isLoading}
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {isLoading && loadingLabel ? loadingLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(dialogNode, document.body);
  }
  return dialogNode;
};
