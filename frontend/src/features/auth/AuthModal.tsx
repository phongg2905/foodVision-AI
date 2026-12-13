import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useManagedDialog } from '../../shared/utils/useManagedDialog';
import { useAuth } from './AuthContext';
import { NewtasteAuthSurface } from './NewtasteAuthSurface';

/**
 * Hộp thoại nổi Đăng nhập / Đăng ký 2 cột chuẩn NEWTASTE duy nhất toàn ứng dụng:
 * - Được mở thống nhất cho cả nút "Đăng nhập / Đăng ký", mục "Tài khoản cá nhân" (khi chưa đăng nhập),
 *   thao tác lưu yêu thích, gửi đánh giá và cổng /admin.
 * - Dùng useManagedDialog để thống nhất quản lý focus, cô lập nền và phím Escape.
 */
export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalInitialView,
    authModalContext,
    closeAuthModal,
  } = useAuth();
  const modalRef = useManagedDialog(isAuthModalOpen, closeAuthModal);

  if (!isAuthModalOpen) {
    return null;
  }

  const modalContent = (
    <div
      ref={modalRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
      data-testid="auth-modal"
      className="fv-dialog-overlay fixed inset-0 z-modal flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
    >
      <div className="fv-dialog-panel relative w-full max-w-[900px] rounded-hero border border-border bg-surface p-6 text-ink shadow-popover sm:p-8 lg:p-9">
        <button
          type="button"
          data-testid="close-auth-modal"
          aria-label="Đóng hộp thoại tài khoản"
          onClick={closeAuthModal}
          className="absolute right-3.5 top-3.5 z-20 inline-flex h-11 w-11 items-center justify-center rounded-control-sm border border-border-strong bg-canvas text-ink transition hover:bg-ink hover:text-white sm:right-4 sm:top-4 sm:h-10 sm:w-10"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <NewtasteAuthSurface
          initialMode={authModalInitialView}
          contextMessage={authModalContext ?? undefined}
        />
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
