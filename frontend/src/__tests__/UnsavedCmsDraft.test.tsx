import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useUnsavedChanges } from '../shared/utils/useUnsavedChanges';
import { AdminNutritionTagsSection } from '../features/admin/AdminNutritionTagsSection';
import * as adminApi from '../shared/api/adminApi';

afterEach(() => vi.restoreAllMocks());

it('guards changed drafts without window.confirm and releases the guard after a confirmed save', () => {
  const nativeConfirm = vi.spyOn(window, 'confirm');
  const { result, rerender } = renderHook(
    ({ value }) => useUnsavedChanges('editor', value),
    { initialProps: { value: 'original' } }
  );
  rerender({ value: 'edited' });
  const event = new Event('foodvision:before-navigate', { cancelable: true });
  expect(window.dispatchEvent(event)).toBe(false);
  expect(nativeConfirm).not.toHaveBeenCalled();
  act(() => result.current.markSaved('edited'));
  rerender({ value: 'edited' });
  expect(
    window.dispatchEvent(new Event('foodvision:before-navigate', { cancelable: true }))
  ).toBe(true);
});

it('opens an in-app ConfirmDialog on Escape, keeps CMS draft when declined and closes when confirmed', async () => {
  vi.spyOn(adminApi, 'listAdminNutritionTags').mockResolvedValue([]);
  const nativeConfirm = vi.spyOn(window, 'confirm');
  render(<AdminNutritionTagsSection />);
  fireEvent.click(await screen.findByTestId('admin-open-create-tag-btn'));
  const input = screen.getByLabelText('Mã định danh (Code)');
  fireEvent.change(input, { target: { value: 'DRAFT_TAG' } });

  // Nhấn Escape mở hộp thoại xác nhận trong ứng dụng thay vì window.confirm
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(await screen.findByTestId('unsaved-changes-dialog')).toBeInTheDocument();
  expect(nativeConfirm).not.toHaveBeenCalled();

  // Từ chối rời đi -> đóng ConfirmDialog, giữ nguyên biểu mẫu và dữ liệu nháp
  fireEvent.click(screen.getByTestId('unsaved-changes-cancel-btn'));
  await waitFor(() => {
    expect(screen.queryByTestId('unsaved-changes-dialog')).not.toBeInTheDocument();
  });
  expect(input).toHaveValue('DRAFT_TAG');
  expect(screen.getByTestId('admin-create-nutrition-tag-form')).toBeInTheDocument();

  // Nhấn Escape lần nữa và xác nhận rời đi -> đóng cả hộp thoại xác nhận và biểu mẫu
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(await screen.findByTestId('unsaved-changes-dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('unsaved-changes-confirm-btn'));
  await waitFor(() => {
    expect(screen.queryByTestId('admin-create-nutrition-tag-form')).not.toBeInTheDocument();
  });
  expect(nativeConfirm).not.toHaveBeenCalled();
});
