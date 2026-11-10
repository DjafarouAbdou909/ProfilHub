import { Link, Outlet } from 'react-router';

export default function AuthLayout() {
  return (
    <div className="auth-page">
      <Link to="/" className="brand auth-brand">Profil<span>Hub</span></Link>
      <main className="auth-card">
        <Outlet />
      </main>
    </div>
  );
}
