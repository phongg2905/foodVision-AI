import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, X } from 'lucide-react';

export function ToastViewport() {
  return createPortal(
    <div id="foodvision-toast-viewport" className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-toast flex flex-col items-end gap-3" />,
    document.body,
  );
}

/** Non-blocking success feedback. Actionable errors stay in the page. */
export function ActionToast({
  message,
  actionLabel,
  onAction,
}: {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(Boolean(message));
    if (!message) return;
    const timeout = window.setTimeout(() => setVisible(false), actionLabel ? 5000 : 3000);
    return () => window.clearTimeout(timeout);
  }, [message, actionLabel]);
  if (!message || !visible) return null;
  const viewport = document.getElementById('foodvision-toast-viewport');
  return createPortal(
    <div className={viewport ? 'pointer-events-none flex w-full justify-end' : 'pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-toast flex justify-end'}>
      <div role="status" className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-control border border-olive-border bg-olive-soft px-4 py-3 text-sm text-olive-text shadow-popover">
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-snug">{message}</p>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={() => {
              setVisible(false);
              onAction();
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-chip border border-olive-border bg-surface px-2.5 text-[13px] font-semibold text-olive-strong transition hover:bg-canvas sm:min-h-[34px]"
          >
            {actionLabel}
          </button>
        )}
        <button type="button" onClick={() => setVisible(false)} aria-label="Đóng thông báo" className="-mr-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control transition hover:bg-surface/60 sm:h-9 sm:w-9">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>, viewport ?? document.body,
  );
}
