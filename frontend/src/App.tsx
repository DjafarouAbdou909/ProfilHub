import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';

import { loginUrl } from './api';
import { Layout } from './components/Layout';
import { Toasts } from './components/Toasts';
import { ErrorBox, Spinner } from './components/ui';
import { useApp } from './context';
import Dashboard from './pages/Dashboard';

const Landing = lazy(() => import('./pages/public/Landing'));
const AuthLayout = lazy(() => import('./pages/auth/AuthLayout'));
const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const ResetComplete = lazy(() => import('./pages/auth/ResetComplete'));
const EditProfile = lazy(() => import('./pages/profile/EditProfile'));
const QRCodePage = lazy(() => import('./pages/QRCodePage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const VisitorsPage = lazy(() => import('./pages/VisitorsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminUserDetail = lazy(() => import('./pages/admin/AdminUserDetail'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RequireAuth({ superuser = false, children }: { superuser?: boolean; children: ReactNode }) {
  const { me } = useApp();
  const location = useLocation();
  if (!me) return <Navigate to={loginUrl(location.pathname + location.search)} replace />;
  if (superuser && !me.is_superuser) return <Navigate to="/app" replace />;
  return children;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { me } = useApp();
  return me ? <Navigate to="/app" replace /> : children;
}

export default function App() {
  const { me, error, refreshMe } = useApp();

  if (me === undefined) {
    return <div className="boot">{error ? <ErrorBox message={error} onRetry={refreshMe} /> : <Spinner />}</div>;
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<div className="boot"><Spinner /></div>}>
        <Routes>
          <Route index element={<GuestOnly><Landing /></GuestOnly>} />

          <Route path="auth" element={<AuthLayout />}>
            <Route path="login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="inscription" element={<GuestOnly><Signup /></GuestOnly>} />
            <Route path="password-reset" element={<ForgotPassword />} />
            <Route path="password-reset/done" element={<ForgotPassword sent />} />
            <Route path="password-reset-confirm/:uid/:token" element={<ResetPassword />} />
            <Route path="password-reset-complete" element={<ResetComplete />} />
          </Route>

          <Route path="app" element={<RequireAuth><Layout /></RequireAuth>}>
            <Route index element={<Dashboard />} />
            <Route path="profil" element={<EditProfile />} />
            <Route path="qrcode" element={<QRCodePage />} />
            <Route path="statistiques" element={<StatsPage />} />
            <Route path="visiteurs" element={<VisitorsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="compte" element={<AccountPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="mypanel" element={<RequireAuth superuser><Layout /></RequireAuth>}>
            <Route index element={<AdminOverview />} />
            <Route path="user/:id" element={<AdminUserDetail />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toasts />
    </BrowserRouter>
  );
}
