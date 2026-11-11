import { Link } from 'react-router';

import { api } from '../../api';
import { BarChart } from '../../components/BarChart';
import { Card, ErrorBox, formatDateTime, PageHeader, Spinner, StatTile } from '../../components/ui';
import { useAsync } from '../../useAsync';

export default function AdminOverview() {
  const { data, error, loading, reload } = useAsync(api.adminOverview, [], { live: true });

  return (
    <>
      <PageHeader title="Panel admin" subtitle="Vue d'ensemble de la plateforme."
        actions={<a href="/petit@/" className="btn btn-ghost">Admin Django</a>} />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="stat-grid">
            <StatTile icon="users" label="Utilisateurs" value={data.users.total} hint={`+${data.users.week} cette semaine`} />
            <StatTile icon="file" label="Avec CV" value={data.users.with_cv} hint={`sur ${data.users.total}`} />
            <StatTile icon="eye" label="Visites" value={data.visits.total} hint={`${data.visits.week} cette semaine`} />
            <StatTile icon="calendar" label="Visites aujourd'hui" value={data.visits.today} />
          </div>
          <Card title="Inscriptions sur 14 jours">
            <BarChart points={data.signups_per_day} label="Inscriptions par jour sur 14 jours" />
          </Card>
          <div className="grid-2">
            <Card title="Derniers inscrits">
              <ul className="admin-list">
                {data.recent_users.map((u) => (
                  <li key={u.id}>
                    <Link to={`/mypanel/user/${u.id}`}>
                      <span className="avatar avatar-soft">{u.username.slice(0, 2).toUpperCase()}</span>
                      <span className="admin-list-main">
                        <strong>{u.username}</strong>
                        <time>{formatDateTime(u.date_joined)}</time>
                      </span>
                      {u.has_cv && <span className="pill pill-green">CV</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Profils les plus visités">
              {data.top_profiles.length ? (
                <ul className="admin-list">
                  {data.top_profiles.map((u) => (
                    <li key={u.id}>
                      <Link to={`/mypanel/user/${u.id}`}>
                        <span className="admin-list-main"><strong>{u.username}</strong></span>
                        <span className="muted">{u.visits} visites</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">Aucune visite pour le moment.</p>}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
