import { api } from '../api';
import { BarChart } from '../components/BarChart';
import { Card, EmptyState, ErrorBox, formatDateTime, PageHeader, Spinner, StatTile } from '../components/ui';
import type { ScanSource } from '../types';
import { useAsync } from '../useAsync';

const SOURCES: { key: ScanSource; label: string }[] = [
  { key: 'qr', label: 'QR code' },
  { key: 'direct', label: 'Lien direct' },
  { key: 'event', label: 'Événement' },
];

export default function StatsPage() {
  const { data, error, loading, reload } = useAsync(api.stats, [], { live: true });

  return (
    <>
      <PageHeader title="Statistiques" subtitle="Qui consulte votre profil, et comment." />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="stat-grid">
            <StatTile icon="eye" label="Total" value={data.total} />
            <StatTile icon="calendar" label="30 derniers jours" value={data.mois} />
            <StatTile icon="chart" label="7 derniers jours" value={data.semaine} />
            <StatTile icon="check" label="Aujourd'hui" value={data.aujourd_hui} />
          </div>
          <Card title="Visites sur 30 jours">
            {data.total > 0 ? <BarChart points={data.scans_par_jour} label="Visites par jour sur 30 jours" /> : (
              <EmptyState icon="chart" title="Pas encore de visites"
                text="Partagez votre lien ou votre QR code pour voir vos premières statistiques." />
            )}
          </Card>
          <div className="grid-2">
            <Card title="Provenance">
              <ul className="bars">
                {SOURCES.map(({ key, label }) => {
                  const count = data.par_source[key];
                  const pct = data.total ? Math.round((count / data.total) * 100) : 0;
                  return (
                    <li key={key}>
                      <span>{label}</span>
                      <div className="bar"><span className={`bar-${key}`} style={{ width: `${pct}%` }} /></div>
                      <strong>{count}</strong>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <Card title="Dernières visites">
              {data.derniers.length ? (
                <ul className="timeline">
                  {data.derniers.map((scan, index) => (
                    <li key={`${scan.created_at}-${index}`}>
                      <span className={`dot dot-${scan.source}`} />
                      <span>{SOURCES.find((s) => s.key === scan.source)?.label}{scan.event && ` · ${scan.event}`}</span>
                      <time>{formatDateTime(scan.created_at)}</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Aucune visite pour le moment.</p>
              )}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
