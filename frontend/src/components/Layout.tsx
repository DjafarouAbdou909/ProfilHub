import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

import { api } from '../api';
import { useMe } from '../context';
import { Icon, type IconName } from './Icon';
import { Avatar, Spinner } from './ui';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/app', label: 'Tableau de bord', icon: 'home', end: true },
  { to: '/app/profil', label: 'Mon profil', icon: 'user' },
  { to: '/app/qrcode', label: 'Mon QR code', icon: 'qr' },
  { to: '/app/statistiques', label: 'Statistiques', icon: 'chart' },
  { to: '/app/visiteurs', label: 'Visiteurs', icon: 'users' },
  { to: '/app/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/app/compte', label: 'Compte', icon: 'settings' },
];

function LogoutButton() {
  const logout = async () => {
    await api.logout().catch(() => undefined);
    window.location.assign('/');
  };
  return (
    <button type="button" className="nav-link nav-button" onClick={logout}>
      <Icon name="logout" />
      Déconnexion
    </button>
  );
}

export function Layout() {
  const me = useMe();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className={`shell ${open ? 'menu-open' : ''}`}>
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <Link to="/app" className="brand">Profil<span>Hub</span></Link>
        <Avatar photoUrl={me.profile.photo_url} initials={me.profile.initials} size={32} />
      </header>

      <aside className="sidebar">
        <Link to="/app" className="brand brand-sidebar">Profil<span>Hub</span></Link>
        <div className="sidebar-user">
          <Avatar photoUrl={me.profile.photo_url} initials={me.profile.initials} size={40} />
          <div>
            <strong>{me.profile.display_name}</strong>
            <span>@{me.username}</span>
          </div>
        </div>
        <nav aria-label="Navigation principale">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
              <Icon name={item.icon} />
              {item.label}
              {item.to === '/app/notifications' && me.unread_notifications > 0 && (
                <span className="badge">{me.unread_notifications}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <a href={me.profile_url} target="_blank" rel="noopener" className="nav-link">
            <Icon name="external" />
            Ma page publique
          </a>
          {me.is_superuser && (
            <NavLink to="/mypanel" className="nav-link">
              <Icon name="shield" />
              Panel admin
            </NavLink>
          )}
          <LogoutButton />
        </div>
      </aside>
      <button type="button" className="backdrop" aria-label="Fermer le menu" onClick={() => setOpen(false)} />

      <main className="content">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
