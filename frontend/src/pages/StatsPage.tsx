import {
  BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip,
} from 'chart.js';
import { useEffect, useRef } from 'react';

import { api } from '../api';
import { Card, EmptyState, ErrorBox, formatDateTime, PageHeader, Spinner, StatTile } from '../components/ui';
import type { ScanSource, Stats } from '../types';
import { useAsync } from '../useAsync';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const SOURCES: { key: ScanSource; label: string }[] = [
  { key: 'qr', label: 'QR code' },
  { key: 'direct', label: 'Lien direct' },
  { key: 'event', label: 'Événement' },
];

function DailyChart({ days }: { days: Stats['scans_par_jour'] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current) return;
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        labels: days.map((d) => d.date),
        datasets: [{ data: days.map((d) => d.count), backgroundColor: '#1558A8', borderRadius: 4, maxBarThickness: 18 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
          y: { beginAtZero: true, ticks: { precision: 0 } },
        },
      },
    });
    return () => chart.destroy();
  }, [days]);
  return <div className="chart"><canvas ref={canvas} aria-label="Visites par jour sur 30 jours" role="img" /></div>;
}

export default function StatsPage() {
  const { data, error, loading, reload } = useAsync(api.stats);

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
            {data.total > 0 ? <DailyChart days={data.scans_par_jour} /> : (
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
