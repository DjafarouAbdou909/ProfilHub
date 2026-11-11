import type {
  AdminOverview, AdminUser, FieldErrors, Me, Notification, Profile, Session, Stats, VisitorsResponse,
} from './types';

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

export function loginUrl(next = window.location.pathname + window.location.search): string {
  return `/auth/login/?next=${encodeURIComponent(next)}`;
}

const PROTECTED_PREFIXES = ['/app', '/mypanel'];

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (method !== 'GET') headers.set('X-CSRFToken', csrfToken());
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api/app${path}`, { ...init, headers, credentials: 'same-origin' });

  const onProtectedPage = PROTECTED_PREFIXES.some((prefix) => window.location.pathname.startsWith(prefix));
  if (response.status === 403 && method === 'GET' && onProtectedPage) {
    // Session expired or logged out in another tab.
    window.location.assign(loginUrl());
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

/**
 * Multipart PATCH of the profile with upload progress (0 to 1).
 * fetch() cannot report upload progress, hence XMLHttpRequest here.
 */
function patchProfileWithProgress(body: FormData, onProgress: (ratio: number) => void): Promise<Profile> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PATCH', '/api/app/profile/');
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('X-CSRFToken', csrfToken());
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onerror = () => reject(new ApiError('Connexion impossible. Vérifiez votre réseau.', 0));
    xhr.onload = () => {
      let data: { detail?: string; errors?: FieldErrors } & Partial<Profile> = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // Non-JSON error page.
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as Profile);
      else reject(new ApiError(data.detail ?? 'Une erreur est survenue. Veuillez réessayer.', xhr.status, data.errors ?? {}));
    };
    xhr.send(body);
  });
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  session: () => request<Session>('/session/'),
  me: () => request<Me>('/me/'),

  login: (body: { username: string; password: string; next?: string }) => post<{ next: string }>('/auth/login/', body),
  logout: () => post<void>('/auth/logout/'),
  signup: (body: { username: string; email: string; password1: string; password2: string }) =>
    post<{ next: string }>('/auth/signup/', body),
  requestPasswordReset: (email: string) => post<{ detail: string }>('/auth/password-reset/', { email }),
  validateResetLink: (uid: string, token: string) =>
    post<{ valid: boolean }>('/auth/password-reset/validate/', { uid, token }),
  confirmPasswordReset: (body: { uid: string; token: string; new_password1: string; new_password2: string }) =>
    post<void>('/auth/password-reset/confirm/', body),

  uploadProfile: patchProfileWithProgress,
  updateProfile: (body: FormData | Record<string, string>) =>
    request<Profile>('/profile/', {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  stats: () => request<Stats>('/stats/'),
  visitors: () => request<VisitorsResponse>('/visitors/'),
  notifications: () => request<{ results: Notification[] }>('/notifications/'),
  markNotificationsRead: () => post<void>('/notifications/read/'),
  resendVerification: () => post<{ detail: string }>('/account/resend-verification/'),
  deactivateAccount: (password: string) => post<void>('/account/deactivate/', { password }),
  changePassword: (body: { old_password: string; new_password1: string; new_password2: string }) =>
    post<void>('/account/password/', body),

  adminOverview: () => request<AdminOverview>('/admin/overview/'),
  adminUser: (id: string) => request<AdminUser>(`/admin/users/${encodeURIComponent(id)}/`),
};
