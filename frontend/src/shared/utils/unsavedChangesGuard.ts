export interface UnsavedGuardEntry {
  id: symbol;
  isDirty: () => boolean;
  isBusy: () => boolean;
  message: string;
  title?: string;
}

export interface PendingDiscardConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  resolve: (confirmed: boolean) => void;
}

const DEFAULT_TITLE = 'Bạn có thay đổi chưa lưu';
const DEFAULT_MESSAGE = 'Bạn có thay đổi chưa lưu. Rời biểu mẫu mà chưa lưu?';
const DEFAULT_CONFIRM_LABEL = 'Rời đi & bỏ thay đổi';
const DEFAULT_CANCEL_LABEL = 'Ở lại biểu mẫu';

const guardEntries = new Set<UnsavedGuardEntry>();
const hostIds: symbol[] = [];
const hostListeners = new Set<() => void>();
let pendingConfirm: PendingDiscardConfirm | null = null;

function notifyHosts() {
  hostListeners.forEach((listener) => listener());
}

export function registerUnsavedGuard(entry: UnsavedGuardEntry): () => void {
  guardEntries.add(entry);
  return () => {
    guardEntries.delete(entry);
  };
}

export function getUnsavedGuardState(): {
  blockedByBusy: boolean;
  dirty: boolean;
  message: string;
  title: string;
} {
  let dirtyEntry: UnsavedGuardEntry | null = null;
  for (const entry of guardEntries) {
    if (entry.isBusy()) {
      return {
        blockedByBusy: true,
        dirty: true,
        message: entry.message || DEFAULT_MESSAGE,
        title: entry.title || DEFAULT_TITLE,
      };
    }
    if (!dirtyEntry && entry.isDirty()) {
      dirtyEntry = entry;
    }
  }
  if (dirtyEntry) {
    return {
      blockedByBusy: false,
      dirty: true,
      message: dirtyEntry.message || DEFAULT_MESSAGE,
      title: dirtyEntry.title || DEFAULT_TITLE,
    };
  }
  return {
    blockedByBusy: false,
    dirty: false,
    message: DEFAULT_MESSAGE,
    title: DEFAULT_TITLE,
  };
}

export function registerConfirmDialogHost(hostId: symbol): () => void {
  hostIds.push(hostId);
  notifyHosts();
  return () => {
    const idx = hostIds.indexOf(hostId);
    if (idx !== -1) hostIds.splice(idx, 1);
    if (hostIds.length === 0 && pendingConfirm) {
      const current = pendingConfirm;
      pendingConfirm = null;
      current.resolve(false);
    }
    notifyHosts();
  };
}

export function isActiveConfirmDialogHost(hostId: symbol): boolean {
  return hostIds[0] === hostId;
}

export function subscribeConfirmDialog(listener: () => void): () => void {
  hostListeners.add(listener);
  return () => {
    hostListeners.delete(listener);
  };
}

export function getPendingDiscardConfirm(): PendingDiscardConfirm | null {
  return pendingConfirm;
}

export function resolvePendingDiscardConfirm(confirmed: boolean): void {
  const current = pendingConfirm;
  if (!current) return;
  pendingConfirm = null;
  notifyHosts();
  current.resolve(confirmed);
}

export function confirmDiscardDialog(options?: {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}): Promise<boolean> {
  if (hostIds.length === 0) {
    return Promise.resolve(false);
  }
  if (pendingConfirm) {
    const previous = pendingConfirm;
    pendingConfirm = null;
    previous.resolve(false);
  }
  return new Promise<boolean>((resolve) => {
    pendingConfirm = {
      title: options?.title ?? DEFAULT_TITLE,
      message: options?.message ?? DEFAULT_MESSAGE,
      confirmLabel: options?.confirmLabel ?? DEFAULT_CONFIRM_LABEL,
      cancelLabel: options?.cancelLabel ?? DEFAULT_CANCEL_LABEL,
      resolve,
    };
    notifyHosts();
  });
}

/**
 * Thực thi hành động điều hướng / đóng biểu mẫu:
 * - Nếu không có bản nháp dở dang: chạy đồng bộ ngay lập tức.
 * - Nếu đang lưu dữ liệu (busy): chặn để tránh mất trạng thái lưu.
 * - Nếu có bản nháp chưa lưu: mở ConfirmDialog trong ứng dụng (không dùng window.confirm).
 */
export function runWithUnsavedGuard(action: () => void): void {
  const state = getUnsavedGuardState();
  if (state.blockedByBusy) return;
  if (!state.dirty) {
    action();
    return;
  }
  void confirmDiscardDialog({
    title: state.title,
    message: state.message,
  }).then((confirmed) => {
    if (confirmed) action();
  });
}
