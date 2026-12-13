import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RecipeDetailView } from '../features/recipes/RecipeDetailView';
import * as userApi from '../shared/api/userFeaturesApi';
import { FeedbackView } from '../shared/api/types';

vi.mock('../features/auth/AuthContext', () => ({ useAuth: () => ({ user: { id: 'a' }, isAuthenticated: true, openAuthModal: vi.fn() }) }));
beforeEach(() => vi.stubEnv('VITE_API_MOCK_MODE', 'true'));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });
const id = '22222222-2222-4222-8222-222222222201';

it('keeps the rating and note on failure, then retries only when explicitly submitted', async () => {
  const submit = vi.spyOn(userApi, 'submitRecipeFeedback')
    .mockRejectedValueOnce(new Error('Mất kết nối khi gửi đánh giá.'))
    .mockResolvedValueOnce({ id: 'feedback', recipe_id: id, rating: 4, created_at: '2026-12-05T00:00:00Z' });
  render(<RecipeDetailView recipeId={id} backLabel="Quay lại" onBack={vi.fn()} />);
  fireEvent.click(await screen.findByTestId('feedback-star-4'));
  fireEvent.change(screen.getByTestId('feedback-note-input'), { target: { value: 'Vừa miệng' } });
  fireEvent.click(screen.getByTestId('feedback-submit-btn'));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Mất kết nối'));
  expect(submit).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('feedback-note-input')).toHaveValue('Vừa miệng');
  expect(screen.getByTestId('feedback-star-4')).toHaveAttribute('aria-checked', 'true');
  fireEvent.click(screen.getByTestId('feedback-submit-btn'));
  await waitFor(() => expect(screen.getByTestId('feedback-status-message')).toHaveTextContent('4/5'));
  expect(submit).toHaveBeenCalledTimes(2);
  const confirm = vi.spyOn(window, 'confirm');
  expect(window.dispatchEvent(new Event('foodvision:before-navigate', { cancelable: true }))).toBe(true);
  expect(confirm).not.toHaveBeenCalled();
});

it('locks duplicate submits and ignores a response after changing recipes', async () => {
  let resolve!: (value: FeedbackView) => void;
  const submit = vi.spyOn(userApi, 'submitRecipeFeedback').mockReturnValue(new Promise((yes) => { resolve = yes; }));
  const { rerender } = render(<RecipeDetailView recipeId={id} backLabel="Quay lại" onBack={vi.fn()} />);
  fireEvent.click(await screen.findByTestId('feedback-star-4'));
  const form = screen.getByTestId('feedback-submit-btn').closest('form')!;
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(submit).toHaveBeenCalledTimes(1);
  const signal = submit.mock.calls[0][1];
  rerender(<RecipeDetailView recipeId="22222222-2222-4222-8222-222222222202" backLabel="Quay lại" onBack={vi.fn()} />);
  await screen.findByTestId('feedback-star-4');
  expect(signal?.aborted).toBe(true);
  await act(async () => resolve({ id: 'old', recipe_id: id, rating: 4, created_at: '2026-12-05T00:00:00Z' }));
  expect(screen.queryByTestId('feedback-status-message')).not.toBeInTheDocument();
  fireEvent.click(screen.getByTestId('feedback-star-4'));
  expect(screen.getByTestId('feedback-submit-btn')).not.toBeDisabled();
});
