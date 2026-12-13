import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog, SelectInput, TextInput } from '../shared/ui';
import {
  CUISINE_DESC_MAP,
  CUISINE_LABELS,
  CUISINE_OPTIONS,
  CUISINE_PILLS,
  getCuisineLabel,
} from '../shared/utils/cuisineLabels';
import { AuthModal } from '../features/auth/AuthModal';
import * as AuthContextModule from '../features/auth/AuthContext';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 3 shared primitives & dialog consolidation', () => {
  it('TextInput associates label, required indicator, error alert and aria-describedby', () => {
    render(
      <TextInput
        label="Địa chỉ email"
        required
        error="Vui lòng nhập email hợp lệ."
        errorId="email-err"
        placeholder="ban@example.com"
      />
    );

    const input = screen.getByLabelText(/Địa chỉ email/i);
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-err');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Vui lòng nhập email hợp lệ.'
    );
  });

  it('SelectInput renders options cleanly and binds inline validation error', () => {
    const onChange = vi.fn();
    render(
      <SelectInput
        label="Nền ẩm thực"
        value="VN"
        onChange={onChange}
        error="Vui lòng chọn ẩm thực"
        options={[
          { value: 'VN', label: 'Món Việt' },
          { value: 'EU', label: 'Món Âu' },
        ]}
      />
    );

    const select = screen.getByLabelText('Nền ẩm thực');
    expect(select).toHaveValue('VN');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng chọn ẩm thực');
    fireEvent.change(select, { target: { value: 'EU' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('ConfirmDialog handles Escape, cancel, confirm, loading lock and inline error', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(
      <ConfirmDialog
        open
        title="Xác nhận bỏ thay đổi?"
        description="Bản nháp hiện tại sẽ không được lưu."
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Ở lại"
        testId="phase3-confirm-dialog"
        confirmTestId="phase3-confirm-btn"
        cancelTestId="phase3-cancel-btn"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    const dialog = screen.getByTestId('phase3-confirm-dialog');
    expect(dialog).toHaveAttribute('role', 'alertdialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');
    expect(dialog).toHaveAttribute('aria-describedby');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('phase3-confirm-btn'));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    // Khi đang xử lý (isLoading) -> khóa Escape và hiển thị lỗi nếu có
    rerender(
      <ConfirmDialog
        open
        title="Xác nhận bỏ thay đổi?"
        description="Bản nháp hiện tại sẽ không được lưu."
        isLoading
        errorMessage="Lỗi mạng tạm thời"
        testId="phase3-confirm-dialog"
        confirmTestId="phase3-confirm-btn"
        cancelTestId="phase3-cancel-btn"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Lỗi mạng tạm thời');
  });

  it('AuthModal closes cleanly via useManagedDialog Escape handler', () => {
    const closeAuthModal = vi.fn();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      isSupabaseReady: false,
      isDevTokenAvailable: false,
      isAuthModalOpen: true,
      authModalInitialView: 'signin',
      authNotice: null,
      openAuthModal: vi.fn(),
      closeAuthModal,
      signInWithPassword: vi.fn(),
      signUpWithPassword: vi.fn(),
      requestPasswordReset: vi.fn(),
      signInWithDevPreset: vi.fn(() => ({ ok: true })),
      signInWithCustomDevUuid: vi.fn(() => ({ ok: true })),
      signOut: vi.fn(),
    });

    render(<AuthModal />);
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closeAuthModal).toHaveBeenCalledTimes(1);
  });

  it('cuisineLabels exports consistent single-source Vietnamese labels', () => {
    expect(CUISINE_LABELS).toEqual({
      VN: 'Món Việt',
      EU: 'Món Âu',
      US: 'Món Mỹ',
    });
    expect(getCuisineLabel('VN')).toBe('Món Việt');
    expect(CUISINE_OPTIONS).toHaveLength(4);
    expect(CUISINE_PILLS.map((p) => p.code)).toEqual(['VN', 'EU', 'US']);
    expect(CUISINE_DESC_MAP.VN).toContain('Việt Nam');
  });
});
