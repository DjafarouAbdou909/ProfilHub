// Icon set from the dashboard mockup (20x20 grid, 1.5px stroke).
const P = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const PATHS = {
  home: <path d="M3.5 9 10 3.5 16.5 9v7a1 1 0 0 1-1 1h-3.2v-4.5H7.7V17H4.5a1 1 0 0 1-1-1V9Z" {...P} />,
  user: <><circle cx="10" cy="6.8" r="3.2" {...P} /><path d="M3.8 16.5c.8-3 3.2-4.5 6.2-4.5s5.4 1.5 6.2 4.5" {...P} /></>,
  qr: (
    <>
      <rect x="3" y="3" width="5.5" height="5.5" rx="1" {...P} />
      <rect x="11.5" y="3" width="5.5" height="5.5" rx="1" {...P} />
      <rect x="3" y="11.5" width="5.5" height="5.5" rx="1" {...P} />
      <path d="M11.5 11.5h2.2v2.2h-2.2zM15 15h2v2h-2zM15 11.5h2M11.5 15.5v1.5" {...P} />
    </>
  ),
  chart: <path d="M3.5 3.5v13h13M7 13V9.5M10.5 13V6.5M14 13v-5" {...P} strokeWidth={1.6} />,
  users: (
    <>
      <circle cx="8" cy="7" r="3" {...P} />
      <path d="M2.5 16c.6-2.8 2.7-4.2 5.5-4.2s4.9 1.4 5.5 4.2M13.5 4.3a3 3 0 0 1 0 5.4M15.5 11.9c1.3.6 2.1 1.8 2.5 4.1" {...P} />
    </>
  ),
  bell: <path d="M5 8a5 5 0 0 1 10 0c0 4 1.5 5 1.5 5h-13S5 12 5 8ZM8.3 16a1.9 1.9 0 0 0 3.4 0" {...P} />,
  gear: (
    <>
      <circle cx="10" cy="10" r="2.5" {...P} />
      <path d="M10 2.8v2M10 15.2v2M17.2 10h-2M4.8 10h-2M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4M15.1 15.1l-1.4-1.4M6.3 6.3 4.9 4.9" {...P} />
    </>
  ),
  phone: <path d="M6.6 3.2 4.4 3.5c-.8.1-1.4.8-1.3 1.6.6 6 5.8 11.2 11.8 11.8.8.1 1.5-.5 1.6-1.3l.3-2.2a1.2 1.2 0 0 0-.8-1.3l-2.4-.8a1.2 1.2 0 0 0-1.3.3l-.9 1a9.6 9.6 0 0 1-4.5-4.5l1-.9c.4-.3.5-.8.3-1.3l-.8-2.4a1.2 1.2 0 0 0-1.3-.8Z" {...P} />,
  printer: <><path d="M6 7.5V3.5h8v4M6 14H4.5A1.5 1.5 0 0 1 3 12.5V9a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 17 9v3.5a1.5 1.5 0 0 1-1.5 1.5H14" {...P} /><rect x="6" y="11.5" width="8" height="5" rx="1" {...P} /></>,
  school: <><path d="M10 4 2.5 7.5 10 11l7.5-3.5L10 4Z" {...P} /><path d="M5.5 9v3.6c0 1.2 2 2.4 4.5 2.4s4.5-1.2 4.5-2.4V9M17.5 7.5V12" {...P} /></>,
  search: <><circle cx="9" cy="9" r="5.5" {...P} /><path d="m13.2 13.2 3.8 3.8" {...P} /></>,
  lock: <><rect x="4" y="9" width="12" height="8.5" rx="2" {...P} /><path d="M7 9V6.8a3 3 0 0 1 6 0V9" {...P} /></>,
  shield: <path d="M10 2.5 4 4.8v4.4c0 3.6 2.5 6.6 6 7.8 3.5-1.2 6-4.2 6-7.8V4.8L10 2.5Z" {...P} />,
  ext: <path d="M8 4.5H5.5a1.5 1.5 0 0 0-1.5 1.5v8.5A1.5 1.5 0 0 0 5.5 16H14a1.5 1.5 0 0 0 1.5-1.5V12M11.5 3.5h5v5M16.5 3.5 9.5 10.5" {...P} />,
  out: <path d="M8 3.5H5.5A1.5 1.5 0 0 0 4 5v10a1.5 1.5 0 0 0 1.5 1.5H8M12.5 6.5 16 10l-3.5 3.5M16 10H8" {...P} />,
  eye: <><path d="M1.8 10S5 4.5 10 4.5 18.2 10 18.2 10 15 15.5 10 15.5 1.8 10 1.8 10Z" {...P} /><circle cx="10" cy="10" r="2.6" {...P} /></>,
  cal: <><rect x="3.5" y="4.5" width="13" height="12" rx="2" {...P} /><path d="M3.5 8.5h13M7 3v3M13 3v3" {...P} /></>,
  trend: <path d="M3 14.5 7.5 10l3 3L17 6.5M12.5 6.5H17V11" {...P} strokeWidth={1.6} />,
  mail: <><rect x="2.8" y="4.5" width="14.4" height="11" rx="2" {...P} /><path d="m3.5 6 6.5 5 6.5-5" {...P} /></>,
  cam: (
    <>
      <path d="M3.5 7.2A1.7 1.7 0 0 1 5.2 5.5h1.3l1-1.5h5l1 1.5h1.3a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7V7.2Z" {...P} />
      <circle cx="10" cy="10.7" r="2.6" {...P} />
    </>
  ),
  text: <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h8" {...P} strokeWidth={1.6} />,
  doc: <><path d="M5 2.8h6.2L15 6.6V16a1.2 1.2 0 0 1-1.2 1.2H5A1.2 1.2 0 0 1 3.8 16V4A1.2 1.2 0 0 1 5 2.8Z" {...P} /><path d="M11 3v4h4" {...P} /></>,
  link: <path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" {...P} />,
  arrow: <path d="M4 10h12M11 5l5 5-5 5" {...P} strokeWidth={1.7} />,
  down: <path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12" {...P} strokeWidth={1.6} />,
  check: <path d="M4.5 10.5 8.2 14l7.3-8" {...P} strokeWidth={2} />,
  alert: <><circle cx="10" cy="10" r="8" {...P} /><path d="M10 6v4.5M10 13.5v.01" {...P} strokeWidth={1.8} /></>,
  copy: <><rect x="7" y="7" width="9" height="9" rx="2" {...P} /><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7" {...P} /></>,
  collapse: <path d="M11.5 5 6.5 10l5 5M16 5v10" {...P} strokeWidth={1.6} />,
  menu: <path d="M3.5 6h13M3.5 10h13M3.5 14h13" {...P} strokeWidth={1.6} />,
  briefcase: <><rect x="3" y="6" width="14" height="10.5" rx="2" {...P} /><path d="M7.5 6V4.8A1.3 1.3 0 0 1 8.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3V6M3 10.5h14" {...P} /></>,
  pin: <><path d="M10 17.5s5.5-4.6 5.5-9a5.5 5.5 0 0 0-11 0c0 4.4 5.5 9 5.5 9Z" {...P} /><circle cx="10" cy="8.5" r="2" {...P} /></>,
  upload: <path d="M10 13V3.5M6 7.5l4-4 4 4M4 16.5h12" {...P} strokeWidth={1.6} />,
  x: <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" {...P} strokeWidth={1.7} />,
  info: <><circle cx="10" cy="10" r="7.5" {...P} /><path d="M10 9v4.5M10 6.5v.01" {...P} strokeWidth={1.8} /></>,
  globe: <><circle cx="10" cy="10" r="7.5" {...P} /><path d="M2.5 10h15M10 2.5c2 2.2 3 4.7 3 7.5s-1 5.3-3 7.5c-2-2.2-3-4.7-3-7.5s1-5.3 3-7.5Z" {...P} /></>,
  crop: <path d="M5.5 2.5v11a1 1 0 0 0 1 1h11M2.5 5.5h11a1 1 0 0 1 1 1v11" {...P} />,
} as const;

export type DbIconName = keyof typeof PATHS;

export function DbIcon({ name }: { name: DbIconName }) {
  return <svg className="db-ic" viewBox="0 0 20 20" fill="none" aria-hidden="true">{PATHS[name]}</svg>;
}

export function BrandMark() {
  return (
    <span className="db-brand-mark" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none">
        <path d="M4 13V3h4.2a3 3 0 0 1 0 6H4" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function DbAvatar({ photoUrl, initials, size, className = '' }: {
  photoUrl: string | null;
  initials: string;
  size: number;
  className?: string;
}) {
  return (
    <span className={`db-avatar ${className}`} style={{ width: size, height: size, fontSize: size * 0.37 }}>
      {photoUrl ? <img src={photoUrl} alt="" /> : initials}
    </span>
  );
}
