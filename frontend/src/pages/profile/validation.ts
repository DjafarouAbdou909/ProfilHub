/** Client-side checks mirroring the server rules (the server stays authoritative). */

export const TEXT_MAX = 100;
export const MAX_PHOTO = 2 * 1024 * 1024;
export const MAX_PHOTO_SOURCE = 15 * 1024 * 1024; // before cropping, which re-encodes it smaller
export const MAX_CV = 5 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL.test(value.trim());

// Same rule as the server: digits, spaces, (), . and -, with an optional leading +.
const PHONE = /^\+?[0-9 ().-]{6,20}$/;

export const isPhone = (value: string) => PHONE.test(value.trim());

/** Parse a URL the way the server accepts it (https is assumed when omitted). */
export function parseUrl(value: string): URL | null {
  const raw = value.trim();
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) return null;
    return url;
  } catch {
    return null;
  }
}

export function hostMatches(url: URL, domain: string) {
  const host = url.hostname.toLowerCase();
  return host === domain || host.endsWith(`.${domain}`);
}

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
}
