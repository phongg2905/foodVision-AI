import { useCallback, useEffect, useRef, useState } from 'react';

/** Named requests: reads supersede older reads, writes can acquire a sync lock. */
export function useRequestScope(scopeKey: string = 'view') {
  const currentScope = useRef(scopeKey);
  currentScope.current = scopeKey;
  const active = useRef(new Map<string, AbortController>());
  const [pending, setPending] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const activeRequests = active.current;
    setPending(new Set());
    return () => {
      activeRequests.forEach((controller) => controller.abort());
      activeRequests.clear();
    };
  }, [scopeKey]);

  const start = useCallback((key: string, replace = true) => {
    if (!replace && active.current.has(key)) return null;
    active.current.get(key)?.abort();
    const controller = new AbortController();
    active.current.set(key, controller);
    setPending(new Set(active.current.keys()));
    const isCurrent = () => currentScope.current === scopeKey &&
      !controller.signal.aborted && active.current.get(key) === controller;
    return {
      signal: controller.signal,
      isCurrent,
      finish: () => {
        if (!isCurrent()) return;
        active.current.delete(key);
        setPending(new Set(active.current.keys()));
      },
    };
  }, [scopeKey]);

  const cancel = useCallback((key: string) => {
    active.current.get(key)?.abort();
    active.current.delete(key);
    setPending(new Set(active.current.keys()));
  }, []);
  return { start, pending, cancel };
}
