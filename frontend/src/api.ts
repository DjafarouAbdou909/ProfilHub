import type { FieldErrors, Me, Notification, Profile, Stats, VisitorsResponse } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
  }
}

export function csrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export function redirectToLogin(): void {
  const next = window.location.pathname + window.location.search;
  window.location.assign(`/auth/login/?next=${encodeURIComponent(next)}`);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (method !== 'GET') headers.set('X-CSRFToken', csrfToken());
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api/app${path}`, { ...init, headers, credentials: 'same-origin' });

  if (response.status === 403 && method === 'GET') {
    // Session expired or logged out in another tab.
    redirectToLogin();
    throw new ApiError('Session expirée.', 403);
  }
  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.detail ?? 'Une erreur est survenue. Veuillez réessayer.';
    throw new ApiError(message, response.status, data.errors ?? {});
  }
  return data as T;
}

export const api = {
  me: () => request<Me>('/me/'),
  updateProfile: (body: FormData | Record<string, string>) =>
    request<Profile>('/profile/', {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  stats: () => request<Stats>('/stats/'),
  visitors: () => request<VisitorsResponse>('/visitors/'),
  notifications: () => request<{ results: Notification[] }>('/notifications/'),
  markNotificationsRead: () => request<void>('/notifications/read/', { method: 'POST' }),
  resendVerification: () => request<{ detail: string }>('/account/resend-verification/', { method: 'POST' }),
  deleteAccount: (password: string) =>
    request<void>('/account/delete/', { method: 'POST', body: JSON.stringify({ password }) }),
};
