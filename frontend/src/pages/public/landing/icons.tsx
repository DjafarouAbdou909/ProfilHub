// Icons from the landing mockup (20x20 grid).
import type { ReactNode } from 'react';

const Svg = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>{children}</svg>
);
const s = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const Check = () => <Svg><path d="M4.5 10.5 8.2 14l7.3-8" {...s} strokeWidth={2} /></Svg>;
export const Cross = () => <Svg><path d="M5 5l10 10M15 5 5 15" {...s} strokeWidth={1.8} /></Svg>;
export const Arrow = () => <Svg><path d="M4 10h12M11 5l5 5-5 5" {...s} strokeWidth={1.8} /></Svg>;
export const Qr = () => (
  <Svg>
    <rect x="3" y="3" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth={1.5} />
    <rect x="11.5" y="3" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth={1.5} />
    <rect x="3" y="11.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth={1.5} />
    <path d="M11.5 11.5h2.2v2.2h-2.2zM15 15h2v2h-2zM15 11.5h2M11.5 15.5v1.5" {...s} strokeWidth={1.5} />
  </Svg>
);
export const Doc = () => (
  <Svg>
    <path d="M5 2.8h6.2L15 6.6V16a1.2 1.2 0 0 1-1.2 1.2H5A1.2 1.2 0 0 1 3.8 16V4A1.2 1.2 0 0 1 5 2.8Z" {...s} strokeWidth={1.5} />
    <path d="M11 3v4h4" {...s} strokeWidth={1.5} />
  </Svg>
);
export const Chart = () => <Svg><path d="M3.5 3.5v13h13M7 13V9.5M10.5 13V6.5M14 13v-5" {...s} strokeWidth={1.6} /></Svg>;
export const Users = () => (
  <Svg>
    <circle cx="8" cy="7" r="3" stroke="currentColor" strokeWidth={1.5} />
    <path d="M2.5 16c.6-2.8 2.7-4.2 5.5-4.2s4.9 1.4 5.5 4.2M13.5 4.3a3 3 0 0 1 0 5.4M15.5 11.9c1.3.6 2.1 1.8 2.5 4.1" {...s} strokeWidth={1.5} />
  </Svg>
);
export const Bell = () => <Svg><path d="M5 8a5 5 0 0 1 10 0c0 4 1.5 5 1.5 5h-13S5 12 5 8ZM8.3 16a1.9 1.9 0 0 0 3.4 0" {...s} strokeWidth={1.5} /></Svg>;
export const Share = () => (
  <Svg>
    <circle cx="5" cy="10" r="2.2" stroke="currentColor" strokeWidth={1.5} />
    <circle cx="15" cy="5" r="2.2" stroke="currentColor" strokeWidth={1.5} />
    <circle cx="15" cy="15" r="2.2" stroke="currentColor" strokeWidth={1.5} />
    <path d="m7 9 6-3M7 11l6 3" stroke="currentColor" strokeWidth={1.5} />
  </Svg>
);
export const Download = () => <Svg><path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12" {...s} strokeWidth={1.7} /></Svg>;

export const LogoMark = () => (
  <span className="lp-logo-mark" aria-hidden="true">
    <svg viewBox="0 0 16 16" fill="none">
      <path d="M4 13V3h4.2a3 3 0 0 1 0 6H4" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);
