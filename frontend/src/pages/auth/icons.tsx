// Icons from the authentication mockup (20x20 grid, 1.6px stroke).
const s = { stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const UserIcon = (p: { className?: string }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...p}>
    <circle cx="10" cy="7" r="3.2" {...s} />
    <path d="M3.5 16.5c.8-3 3.3-4.5 6.5-4.5s5.7 1.5 6.5 4.5" {...s} />
  </svg>
);

export const LockIcon = (p: { className?: string }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...p}>
    <rect x="4" y="9" width="12" height="8" rx="2" {...s} />
    <path d="M7 9V6.5a3 3 0 0 1 6 0V9" {...s} />
  </svg>
);

export const MailIcon = (p: { className?: string }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...p}>
    <rect x="2.5" y="4.5" width="15" height="11" rx="2" {...s} />
    <path d="m3 5.5 7 5.5 7-5.5" {...s} />
  </svg>
);

export const AlertIcon = (p: { className?: string }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...p}>
    <circle cx="10" cy="10" r="8" {...s} />
    <path d="M10 6v4.5M10 13.5v.01" {...s} strokeWidth={1.8} />
  </svg>
);

export const CheckIcon = (p: { className?: string }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...p}>
    <path d="m4.5 10.5 3.5 3.5 7.5-8" {...s} strokeWidth={1.8} />
  </svg>
);

export const EyeIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M1.8 10S5 4.5 10 4.5 18.2 10 18.2 10 15 15.5 10 15.5 1.8 10 1.8 10Z" {...s} />
    <circle cx="10" cy="10" r="2.6" {...s} />
  </svg>
);

export const EyeOffIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M3 3l14 14M8.2 4.8A8 8 0 0 1 10 4.5c5 0 8.2 5.5 8.2 5.5a14 14 0 0 1-2.6 3.2M5.4 6.6A14 14 0 0 0 1.8 10s3.2 5.5 8.2 5.5c1.1 0 2.1-.3 3-.7" {...s} />
  </svg>
);

export const ArrowIcon = () => (
  <svg className="au-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M4 10h12M11 5l5 5-5 5" {...s} strokeWidth={1.8} />
  </svg>
);

export const ShieldIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 1.8 2.8 3.9v3.7c0 3 2.1 5.5 5.2 6.6 3.1-1.1 5.2-3.6 5.2-6.6V3.9L8 1.8Z" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

export const LogoMark = () => (
  <span className="au-logo-mark" aria-hidden="true">
    <svg viewBox="0 0 16 16" fill="none">
      <path d="M4 13V3h4.2a3 3 0 0 1 0 6H4" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);
