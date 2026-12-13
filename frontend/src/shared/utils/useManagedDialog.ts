import { useEffect, useRef } from 'react';
import { useModalFocus } from './useModalFocus';

/** Focus, background isolation and Escape share the same close/draft policy. */
export function useManagedDialog(open: boolean, onRequestClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const latestClose = useRef(onRequestClose);
  latestClose.current = onRequestClose;
  useModalFocus(ref, open);
  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    const close = (event: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]');
      if (event.key === 'Escape' && dialogs[dialogs.length - 1] === ref.current) {
        event.preventDefault();
        latestClose.current();
      }
    };
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === el) {
        latestClose.current();
      }
    };
    document.addEventListener('keydown', close);
    el?.addEventListener('click', handleBackdropClick);
    return () => {
      document.removeEventListener('keydown', close);
      el?.removeEventListener('click', handleBackdropClick);
    };
  }, [open]);
  return ref;
}
