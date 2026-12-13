import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFavoriteMutation } from '../shared/utils/useFavoriteMutation';
import { addFavorite, removeFavorite } from '../shared/api/userFeaturesApi';

vi.mock('../shared/api/userFeaturesApi', () => ({
  addFavorite: vi.fn(), removeFavorite: vi.fn(),
}));

function deferred() {
  let resolve!: (value: never) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<never>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve: () => resolve(undefined as never), reject };
}

beforeEach(() => vi.resetAllMocks());

describe('Favorite mutation reliability', () => {
  it('locks duplicate clicks per recipe while allowing another recipe to save', async () => {
    const request = deferred();
    vi.mocked(addFavorite).mockReturnValue(request.promise);
    const saved = vi.fn();
    const { result } = renderHook(() => useFavoriteMutation('user-a', saved));
    act(() => {
      void result.current.mutate('one', true);
      void result.current.mutate('one', true);
      void result.current.mutate('two', true);
    });
    expect(addFavorite).toHaveBeenCalledTimes(2);
    expect(result.current.pendingIds.size).toBe(2);
    await act(async () => request.resolve());
    expect(saved).toHaveBeenCalledTimes(2);
    expect(result.current.pendingIds.size).toBe(0);
  });

  it('keeps state unchanged on failure and retries the original remove intent', async () => {
    vi.mocked(removeFavorite).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce();
    const saved = vi.fn();
    const { result } = renderHook(() => useFavoriteMutation('user-a', saved));
    await act(async () => { await result.current.mutate('one', false); });
    expect(saved).not.toHaveBeenCalled();
    expect(result.current.failure?.message).toContain('Chưa thể bỏ lưu');
    act(() => result.current.retry());
    await waitFor(() => expect(saved).toHaveBeenCalledWith('one', false));
    expect(addFavorite).not.toHaveBeenCalled();
    expect(result.current.failure).toBeNull();
  });

  it('aborts old requests and ignores late responses after switching account', async () => {
    const request = deferred();
    vi.mocked(addFavorite).mockReturnValue(request.promise);
    const saved = vi.fn();
    const { result, rerender } = renderHook(({ account }) => useFavoriteMutation(account, saved), {
      initialProps: { account: 'user-a' },
    });
    act(() => { void result.current.mutate('one', true); });
    const signal = vi.mocked(addFavorite).mock.calls[0][1];
    rerender({ account: 'user-b' });
    expect(signal?.aborted).toBe(true);
    await act(async () => request.resolve());
    expect(saved).not.toHaveBeenCalled();
    expect(result.current.success).toBeNull();
    expect(result.current.pendingIds.size).toBe(0);
  });

  it('ignores a rejected request after unmount', async () => {
    const request = deferred();
    vi.mocked(addFavorite).mockReturnValue(request.promise);
    const saved = vi.fn();
    const { result, unmount } = renderHook(() => useFavoriteMutation('user-a', saved));
    act(() => { void result.current.mutate('one', true); });
    unmount();
    await act(async () => request.reject(new Error('late failure')));
    expect(saved).not.toHaveBeenCalled();
  });
});
