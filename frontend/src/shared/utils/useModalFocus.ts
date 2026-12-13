import { useEffect, type RefObject } from 'react';

let openModals = 0;
let rootWasInert = false;
let bodyOverflow = '';
export function useModalFocus(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const modal = ref.current;
    if (!enabled || !modal) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.getElementById('root');
    if (openModals++ === 0) {
      bodyOverflow = document.body.style.overflow;
      rootWasInert = Boolean(root?.hasAttribute('inert'));
      root?.setAttribute('inert', '');
    }
    document.body.style.overflow = 'hidden';
    const controls = () => Array.from(modal.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]')).filter((node) => !node.closest('[hidden], [inert]') && node.getClientRects().length > 0);
    const timer = window.setTimeout(() => (controls()[0] ?? modal).focus(), 0);
    const trap = (event: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== modal || event.key !== 'Tab') return;
      const nodes = controls();
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (!first) { event.preventDefault(); modal.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', trap);
      if (--openModals === 0) {
        if (!rootWasInert) root?.removeAttribute('inert');
        document.body.style.overflow = bodyOverflow;
      }
      if (previous?.isConnected && (openModals === 0 || previous.closest('[role="dialog"], [role="alertdialog"]'))) previous.focus({ preventScroll: true });
    };
  }, [ref, enabled]);
}
