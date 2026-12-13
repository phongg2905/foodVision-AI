import { ApiClientError } from '../api/client';
import { useEffect, useRef, useState } from 'react';
import { addFavorite, removeFavorite } from '../api/userFeaturesApi';

interface FavoriteFailure {
  recipeId: string;
  saved: boolean;
  message: string;
}

/** Lock synchronously per recipe; ignore results belonging to an old session. */
export function useFavoriteMutation(
  sessionKey: string,
  onSaved: (recipeId: string, saved: boolean) => void,
) {
  const session = useRef(sessionKey);
  session.current = sessionKey;
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  const requests = useRef(new Map<string, AbortController>());
  const [state, setState] = useState<{
    sessionKey: string;
    pending: Set<string>;
    failure: FavoriteFailure | null;
    success: string | null;
    successVersion: number;
  }>({ sessionKey, pending: new Set(), failure: null, success: null, successVersion: 0 });

  useEffect(() => {
    const activeRequests = requests.current;
    setState({ sessionKey, pending: new Set(), failure: null, success: null, successVersion: 0 });
    return () => {
      activeRequests.forEach((controller) => controller.abort());
      activeRequests.clear();
    };
  }, [sessionKey]);

  const mutate = async (recipeId: string, saved: boolean) => {
    if (!sessionKey || requests.current.has(recipeId)) return false;
    const controller = new AbortController();
    requests.current.set(recipeId, controller);
    const isCurrent = () =>
      !controller.signal.aborted && session.current === sessionKey;
    setState((prev) => ({
      ...prev,
      sessionKey,
      pending: new Set(prev.pending).add(recipeId),
      failure: prev.failure?.recipeId === recipeId ? null : prev.failure,
      success: null,
    }));
    try {
      if (saved) await addFavorite(recipeId, controller.signal);
      else await removeFavorite(recipeId, controller.signal);
      if (!isCurrent()) return false;
      onSavedRef.current(recipeId, saved);
      setState((prev) => ({
        ...prev,
        successVersion: prev.successVersion + 1,
        success: saved ? 'Đã lưu món vào danh sách yêu thích.' : 'Đã bỏ lưu món yêu thích.',
      }));
      return true;
    } catch (error) {
      if (!isCurrent()) return false;
      setState((prev) => ({
        ...prev,
        failure: {
          recipeId,
          saved,
          message: error instanceof ApiClientError && error.status === 401 ? error.message : saved
            ? 'Chưa thể lưu món yêu thích. Kiểm tra kết nối rồi thử lại.'
            : 'Chưa thể bỏ lưu món yêu thích. Kiểm tra kết nối rồi thử lại.',
        },
      }));
      return false;
    } finally {
      if (requests.current.get(recipeId) === controller) requests.current.delete(recipeId);
      if (isCurrent()) setState((prev) => {
        const pending = new Set(prev.pending);
        pending.delete(recipeId);
        return { ...prev, pending };
      });
    }
  };

  const current = state.sessionKey === sessionKey;
  return {
    pendingIds: current ? state.pending : new Set<string>(),
    failure: current ? state.failure : null,
    success: current ? state.success : null,
    successVersion: state.successVersion,
    mutate,
    retry: () => {
      if (current && state.failure) void mutate(state.failure.recipeId, state.failure.saved);
    },
  };
}
