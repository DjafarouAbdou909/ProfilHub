import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

import { sameData, useLiveRefresh } from './live';

interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
  setData: (data: T) => void;
}

/**
 * Load data on mount and when `deps` change, with loading/error state and a reload function.
 * With `live`, the data is refreshed in the background while the page is visible.
 */
export function useAsync<T>(
  load: () => Promise<T>,
  deps: DependencyList = [],
  { live = false }: { live?: boolean } = {},
): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const latestLoad = useRef(load);
  const generation = useRef(0);
  useEffect(() => {
    latestLoad.current = load;
  });

  useEffect(() => {
    const current = ++generation.current;
    setLoading(true);
    load()
      .then((result) => {
        if (current === generation.current) {
          setData(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (current === generation.current) setError(err instanceof Error ? err.message : 'Erreur de chargement.');
      })
      .finally(() => {
        if (current === generation.current) setLoading(false);
      });
    return () => {
      generation.current++;
    };
    // `load` is recreated on every render; reloads are driven by `deps` and `attempt`.
  }, [attempt, ...deps]);

  // Background refresh: no spinner, keeps the current data on a transient error,
  // and keeps the same object when nothing changed so nothing re-renders.
  const refresh = useCallback(() => {
    const current = generation.current;
    latestLoad.current()
      .then((result) => {
        if (current !== generation.current) return;
        setData((previous) => (sameData(previous, result) ? previous : result));
        setError(null);
      })
      .catch(() => undefined);
  }, []);
  useLiveRefresh(refresh, live);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, error, loading, reload, setData };
}
