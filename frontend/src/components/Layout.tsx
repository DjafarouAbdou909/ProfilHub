import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';

import { csrfToken } from '../api';
import { useApp, useMe } from '../context';
import { Icon, type IconName } from './Icon';
import { Avatar, Spinner } from './ui';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Tableau de bord', icon: 'home', end: true },
  { to: '/profil', label: 'Mon profil', icon: 'user' },
  { to: '/qrcode', label: 'Mon QR code', icon: 'qr' },
  { to: '/statistiques', label: 'Statistiques', icon: 'chart' },
  { to: '/visiteurs', label: 'Visiteurs', icon: 'users' },
  { to: '/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/compte', label: 'Compte', icon: 'settings' },
];

function LogoutButton() {
  return (
    <form method="post" action="/auth/logout/">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken()} />
      <button type="submit" className="nav-link nav-button">
        <Icon name="logout" />
        Déconnexion
      </button>
    </form>
  );
}

function Toasts() {
  const { toasts, dismiss } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.level}`}>
          <Icon name={toast.level === 'error' ? 'alert' : 'check'} size={16} />
          <span>{toast.message}</span>
          <button type="button" aria-label="Fermer" onClick={() => dismiss(toast.id)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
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
        <a href="/" className="brand">Profil<span>Hub</span></a>
        <Avatar photoUrl={me.profile.photo_url} initials={me.profile.initials} size={32} />
      </header>

      <aside className="sidebar">
        <a href="/" className="brand brand-sidebar">Profil<span>Hub</span></a>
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
              {item.to === '/notifications' && me.unread_notifications > 0 && (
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
          {me.urls.admin_panel && (
            <a href={me.urls.admin_panel} className="nav-link">
              <Icon name="shield" />
              Panel admin
            </a>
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
      <Toasts />
    </div>
  );
}
