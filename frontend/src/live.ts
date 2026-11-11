import { useEffect, useRef } from 'react';

/** How often visible pages refresh their data. */
export const LIVE_INTERVAL = 20_000;

/** True when two JSON payloads hold the same data. */
export function sameData(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Call `refresh` every `interval` while the tab is visible, and as soon as the
 * user comes back to it, so pages stay current without a manual reload.
 */
export function useLiveRefresh(refresh: () => void, enabled = true, interval = LIVE_INTERVAL) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    const run = () => {
      last = Date.now();
      latest.current();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') run();
    }, interval);
    const onReturn = () => {
      if (document.visibilityState === 'visible' && Date.now() - last > 3000) run();
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
    };
  }, [enabled, interval]);
}
