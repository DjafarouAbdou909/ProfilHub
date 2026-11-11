import { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

import { api } from '../api';
import { useMe } from '../context';
import { BrandMark, DbAvatar, DbIcon, type DbIconName } from './layout/icons';
import './layout/layout.css';
import { Spinner } from './ui';
import { ModuleField } from './ModuleField';

interface NavItem { to: string; label: string; icon: DbIconName; end?: boolean }

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Espace',
    items: [
      { to: '/app', label: 'Tableau de bord', icon: 'home', end: true },
      { to: '/app/profil', label: 'Mon profil', icon: 'user' },
      { to: '/app/qrcode', label: 'Mon QR code', icon: 'qr' },
    ],
  },
  {
    title: 'Audience',
    items: [
      { to: '/app/statistiques', label: 'Statistiques', icon: 'chart' },
      { to: '/app/visiteurs', label: 'Visiteurs', icon: 'users' },
      { to: '/app/notifications', label: 'Notifications', icon: 'bell' },
    ],
  },
];

const TABS: NavItem[] = [
  { to: '/app', label: 'Accueil', icon: 'home', end: true },
  { to: '/app/profil', label: 'Profil', icon: 'user' },
  { to: '/app/qrcode', label: 'QR code', icon: 'qr' },
  { to: '/app/statistiques', label: 'Stats', icon: 'chart' },
];

const RAIL_KEY = 'ph-rail';

function initialRail(): boolean {
  try {
    const stored = localStorage.getItem(RAIL_KEY);
    if (stored) return stored === '1';
  } catch {
    // Storage can be unavailable (private mode); fall back to the viewport.
  }
  return window.innerWidth >= 821 && window.innerWidth <= 1100;
}

export function Layout() {
  const me = useMe();
  const { pathname } = useLocation();
  const [rail, setRail] = useState(initialRail);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    if (!drawer) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    const desktop = window.matchMedia('(min-width: 821px)');
    const onChange = () => desktop.matches && setDrawer(false);
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onChange);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onChange);
    };
  }, [drawer]);

  const toggleRail = useCallback(() => {
    setRail((current) => {
      try {
        localStorage.setItem(RAIL_KEY, current ? '0' : '1');
      } catch {
        // Preference is only kept for this visit.
      }
      return !current;
    });
  }, []);

  const logout = async () => {
    await api.logout().catch(() => undefined);
    window.location.assign('/');
  };

  const { profile } = me;
  const settings: NavItem[] = [
    { to: '/app/compte', label: 'Compte', icon: 'gear' },
    ...(me.is_superuser ? [{ to: '/mypanel', label: 'Panel admin', icon: 'shield' as const }] : []),
  ];

  const renderItem = (item: NavItem) => (
    <NavLink key={item.to} to={item.to} end={item.end} data-tip={item.label}>
      <DbIcon name={item.icon} />
      <span className="db-label">{item.label}</span>
      {item.to === '/app/notifications' && me.unread_notifications > 0 && (
        <span className="db-badge">{me.unread_notifications}</span>
      )}
    </NavLink>
  );

  return (
    <div className={`db${rail ? ' is-rail' : ''}${drawer ? ' is-open' : ''}`}>
      <aside className="db-side" id="db-side" aria-label="Navigation du tableau de bord">
        <ModuleField className="db-side-art" seed={me.username} cols={26} rows={16} dir="down" density={0.5} eye={false} />
        <Link className="db-brand" to="/app" aria-label="ProfilHub, tableau de bord">
          <BrandMark /><span className="db-brand-word">ProfilHub</span>
        </Link>

        <Link className="db-me" to="/app/compte" data-tip={profile.display_name}>
          <DbAvatar photoUrl={profile.photo_url} initials={profile.initials} size={38} />
          <span><b>{profile.display_name}</b><small>@{me.username}</small></span>
        </Link>

        <nav className="db-nav" aria-label="Principal">
          {[...GROUPS, { title: 'Paramètres', items: settings }].map((group) => (
            <div className="db-grp" key={group.title}>
              <div className="db-grp-t">{group.title}</div>
              {group.items.map(renderItem)}
            </div>
          ))}
        </nav>

        <div className="db-side-foot">
          <nav className="db-nav" aria-label="Secondaire">
            <button type="button" className="db-collapse" onClick={toggleRail} aria-pressed={rail}
              data-tip={rail ? 'Agrandir le menu' : 'Réduire le menu'}>
              <DbIcon name="collapse" />
              <span className="db-label">Réduire le menu</span>
            </button>
            <a href={me.profile_url} target="_blank" rel="noopener" data-tip="Ma page publique">
              <DbIcon name="ext" /><span className="db-label">Ma page publique</span>
            </a>
            <button type="button" className="db-danger" onClick={logout} data-tip="Déconnexion">
              <DbIcon name="out" /><span className="db-label">Déconnexion</span>
            </button>
          </nav>
        </div>
      </aside>
      <button type="button" className="db-scrim" aria-label="Fermer le menu" tabIndex={-1} onClick={() => setDrawer(false)} />

      <div className="db-main">
        <header className="db-topbar">
          <Link className="db-brand" to="/app"><BrandMark />ProfilHub</Link>
          <Link to="/app/compte" aria-label="Mon compte">
            <DbAvatar photoUrl={profile.photo_url} initials={profile.initials} size={34} />
          </Link>
        </header>
        <main className="db-page">
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <nav className="db-tabbar" aria-label="Navigation mobile">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end}><DbIcon name={tab.icon} />{tab.label}</NavLink>
        ))}
        <button type="button" aria-label="Ouvrir le menu" aria-controls="db-side" aria-expanded={drawer}
          onClick={() => setDrawer(!drawer)}>
          <DbIcon name="menu" />Menu
        </button>
      </nav>
    </div>
  );
}
