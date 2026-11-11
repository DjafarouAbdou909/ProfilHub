import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api } from './api';
import { sameData, useLiveRefresh } from './live';
import type { Me, Profile } from './types';

export type ToastLevel = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  level: ToastLevel;
  message: string;
}

interface AppState {
  /** Logged-in user, or null for visitors. Undefined until the session is loaded. */
  me: Me | null | undefined;
  error: string | null;
  refreshMe: () => Promise<void>;
  setProfile: (profile: Profile) => void;
  setUnread: (count: number) => void;
  toasts: Toast[];
  notify: (message: string, level?: ToastLevel) => void;
  dismiss: (id: number) => void;
}

const AppContext = createContext<AppState | null>(null);

let nextToastId = 1;

export function AppProvider({ children, initialMessages }: { children: ReactNode; initialMessages: Toast[] }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>(initialMessages);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message: string, level: ToastLevel = 'success') => {
      const id = nextToastId++;
      setToasts((list) => [...list, { id, level, message }]);
      window.setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  const refreshMe = useCallback(async () => {
    try {
      setMe((await api.session()).user);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de joindre le serveur.');
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  // Keep the session current (unread count, email verification, profile) without a reload.
  // Errors are ignored here: the next refresh retries.
  const pollMe = useCallback(() => {
    api.session()
      .then(({ user }) => setMe((current) => (sameData(current, user) ? current : user)))
      .catch(() => undefined);
  }, []);
  useLiveRefresh(pollMe, Boolean(me));

  useEffect(() => {
    const timers = initialMessages.map((t) => window.setTimeout(() => dismiss(t.id), 6000));
    return () => timers.forEach(window.clearTimeout);
  }, [initialMessages, dismiss]);

  // Stable identities: these only use functional state updates.
  const setProfile = useCallback(
    (profile: Profile) => setMe((current) => (current ? { ...current, profile } : current)),
    [],
  );
  const setUnread = useCallback(
    (count: number) => setMe((current) => (current ? { ...current, unread_notifications: count } : current)),
    [],
  );

  const value = useMemo<AppState>(
    () => ({ me, error, refreshMe, setProfile, setUnread, toasts, notify, dismiss }),
    [me, error, refreshMe, setProfile, setUnread, toasts, notify, dismiss],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

/** Current user, for pages rendered behind RequireAuth. */
export function useMe(): Me {
  const { me } = useApp();
  if (!me) throw new Error('useMe used outside of an authenticated route');
  return me;
}

export function readInitialMessages(): Toast[] {
  const element = document.getElementById('django-messages');
  if (!element?.textContent) return [];
  try {
    const parsed = JSON.parse(element.textContent) as { level: ToastLevel; message: string }[];
    return parsed.map((m) => ({ id: nextToastId++, ...m }));
  } catch {
    return [];
  }
}
