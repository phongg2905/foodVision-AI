import { lazy } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { FeatureBoundary } from '../shared/ui/FeatureBoundary';

afterEach(() => vi.restoreAllMocks());

it('shows a recoverable failure for a rejected feature import and resets on navigation', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const brokenImport = vi.fn().mockRejectedValue(new Error('Failed to fetch dynamically imported module'));
  const Broken = lazy(brokenImport);
  const back = vi.fn();
  const { rerender } = render(<FeatureBoundary resetKey="broken" onBack={back}><Broken /></FeatureBoundary>);
  expect(await screen.findByText('Chưa mở được màn hình này')).toBeInTheDocument();
  expect(brokenImport).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole('button', { name: 'Quay lại' }));
  expect(back).toHaveBeenCalledOnce();
  rerender(<FeatureBoundary resetKey="home" onBack={back}><h1>Trang chủ hoạt động</h1></FeatureBoundary>);
  expect(await screen.findByRole('heading', { name: 'Trang chủ hoạt động' })).toBeInTheDocument();
});
