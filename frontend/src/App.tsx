import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';

import { Layout } from './components/Layout';
import { ErrorBox, Spinner } from './components/ui';
import { useApp } from './context';
import Dashboard from './pages/Dashboard';

// Heavier pages (charts, forms) are loaded on demand.
const EditProfile = lazy(() => import('./pages/EditProfile'));
const QRCodePage = lazy(() => import('./pages/QRCodePage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const VisitorsPage = lazy(() => import('./pages/VisitorsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  const { me, error, refreshMe } = useApp();

  if (error && !me) {
    return (
      <div className="boot">
        <ErrorBox message={error} onRetry={refreshMe} />
      </div>
    );
  }
  if (!me) {
    return (
      <div className="boot">
        <Spinner />
      </div>
    );
  }

  return (
    <BrowserRouter basename="/app">
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="profil" element={<EditProfile />} />
          <Route path="qrcode" element={<QRCodePage />} />
          <Route path="statistiques" element={<StatsPage />} />
          <Route path="visiteurs" element={<VisitorsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="compte" element={<AccountPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
