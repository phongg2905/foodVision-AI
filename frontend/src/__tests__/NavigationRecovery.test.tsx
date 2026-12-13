import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from '../App';
import { resetMockPreferencesStore } from '../shared/api/preferencesApi';
import { resetMockUserFeaturesStore } from '../shared/api/userFeaturesApi';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('keeps the profile draft and restores its URL via in-app ConfirmDialog when history navigation or sign-out is declined', async () => {
  vi.stubEnv('VITE_API_MOCK_MODE', 'true');
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  resetMockPreferencesStore();
  resetMockUserFeaturesStore();
  const nativeConfirm = vi.spyOn(window, 'confirm');

  render(<App />);
  fireEvent.click(screen.getByTestId('open-navigation-drawer'));
  fireEvent.click(screen.getByTestId('drawer-nav-preferences'));
  fireEvent.click(screen.getByTestId('dev-login-user-a'));
  await screen.findByTestId('preferences-view');

  const input = await screen.findByTestId('allergic-search-input');
  fireEvent.change(input, { target: { value: 'dau' } });
  fireEvent.click(await screen.findByTestId('add-allergic-option-dau-hu'));
  await waitFor(() =>
    expect(screen.getByTestId('save-preferences-btn')).not.toBeDisabled()
  );

  // Mô phỏng điều hướng popstate không có app metadata -> URL khôi phục ngay và mở ConfirmDialog trong app
  window.history.pushState({}, '', '/?tab=recipes');
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(await screen.findByTestId('unsaved-changes-dialog')).toBeInTheDocument();
  expect(window.location.search).toBe('?tab=preferences');
  expect(nativeConfirm).not.toHaveBeenCalled();

  // Người dùng chọn ở lại biểu mẫu -> giữ nguyên trang hồ sơ và bản nháp dị ứng
  fireEvent.click(screen.getByTestId('unsaved-changes-cancel-btn'));
  await waitFor(() => {
    expect(screen.queryByTestId('unsaved-changes-dialog')).not.toBeInTheDocument();
  });
  expect(window.location.search).toBe('?tab=preferences');
  expect(screen.getByTestId('preferences-view')).toBeInTheDocument();
  expect(screen.getByTestId('allergic-chip-dau-hu')).toBeInTheDocument();

  // Thử đăng xuất khi còn bản nháp -> mở ConfirmDialog, từ chối thì vẫn ở trang hồ sơ
  fireEvent.click(screen.getByTestId('preferences-signout-btn'));
  expect(await screen.findByTestId('unsaved-changes-dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('unsaved-changes-cancel-btn'));
  await waitFor(() => {
    expect(screen.queryByTestId('unsaved-changes-dialog')).not.toBeInTheDocument();
  });
  expect(screen.getByTestId('preferences-view')).toBeInTheDocument();
  expect(nativeConfirm).not.toHaveBeenCalled();
});
