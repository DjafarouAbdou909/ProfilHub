import { api } from '../api';
import { Icon } from '../components/Icon';
import { Card, EmptyState, ErrorBox, formatDateTime, PageHeader, Spinner, StatTile } from '../components/ui';
import { useAsync } from '../useAsync';

export default function VisitorsPage() {
  const { data, error, loading, reload } = useAsync(api.visitors, [], { live: true });

  return (
    <>
      <PageHeader title="Visiteurs" subtitle="Les personnes qui vous ont laissé leurs coordonnées." />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="stat-grid stat-grid-3">
            <StatTile icon="users" label="Total" value={data.counts.total} />
            <StatTile icon="mail" label="Avec email" value={data.counts.avec_email} />
            <StatTile icon="calendar" label="Cette semaine" value={data.counts.semaine} />
          </div>
          <Card>
            {data.results.length === 0 ? (
              <EmptyState icon="users" title="Aucun visiteur identifié"
                text="Les visiteurs de votre page peuvent vous laisser leur nom et leur téléphone." />
            ) : (
              <ul className="visitors">
                {data.results.map((v) => (
                  <li key={v.id}>
                    <span className="avatar avatar-soft">{v.nom.slice(0, 2).toUpperCase()}</span>
                    <div className="visitor-main">
                      <strong>{v.nom}</strong>
                      {v.message && <p className="visitor-message">« {v.message} »</p>}
                      <time>{formatDateTime(v.created_at)}</time>
                    </div>
                    <div className="visitor-actions">
                      {v.telephone_wa && (
                        <a className="btn btn-ghost btn-sm" href={`https://wa.me/${v.telephone_wa}`} target="_blank" rel="noopener">
                          <Icon name="phone" size={14} /> {v.telephone}
                        </a>
                      )}
                      {v.email && (
                        <a className="btn btn-ghost btn-sm" href={`mailto:${v.email}`}>
                          <Icon name="mail" size={14} /> {v.email}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  );
}
