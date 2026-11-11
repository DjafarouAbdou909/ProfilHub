import { useMemo } from 'react';
import { Link } from 'react-router';

import { api } from '../api';
import { StackedBarChart } from '../components/BarChart';
import { DbIcon } from '../components/layout/icons';
import { ErrorBox, Spinner } from '../components/ui';
import type { ScanSource, Stats } from '../types';
import { useAsync } from '../useAsync';
import './dashboard.css';
import './flat.css';
import './stats.css';

const SOURCES: { key: ScanSource; label: string; color: string }[] = [
  { key: 'qr', label: 'QR code', color: '#1f5bf2' },
  { key: 'direct', label: 'Lien direct', color: '#9db8ff' },
  { key: 'event', label: 'Événement', color: '#12b886' },
];

/** Daily visits per source; direct visits are what remains after QR and event scans. */
function dailyBySource(stats: Stats) {
  const qr = stats.qr_par_jour.map((d) => d.count);
  const event = stats.event_par_jour.map((d) => d.count);
  const direct = stats.scans_par_jour.map((d, i) => Math.max(0, d.count - qr[i] - event[i]));
  const data: Record<ScanSource, number[]> = { qr, direct, event };
  return SOURCES.filter((s) => stats.par_source[s.key] > 0).map((s) => ({ label: s.label, color: s.color, data: data[s.key] }));
}

const sum = (days: Stats['scans_par_jour']) => days.reduce((total, d) => total + d.count, 0);
function Trend({ now, before }: { now: number; before: number }) {
  const diff = now - before;
  if (diff === 0) return <span className="st-trend">= semaine précédente</span>;
  return (
    <span className={`st-trend ${diff > 0 ? 'is-up' : 'is-down'}`}>
      {diff > 0 ? '+' : '−'}{Math.abs(diff)} vs semaine précédente
    </span>
  );
}


function SourcesChart({ stats }: { stats: Stats }) {
  const labels = useMemo(() => stats.scans_par_jour.map((d) => d.date), [stats]);
  const stacks = useMemo(() => dailyBySource(stats), [stats]);
  return <StackedBarChart labels={labels} stacks={stacks} label="Visites par jour sur 30 jours, par provenance" />;
}

export default function StatsPage() {
  const { data, error, loading, reload } = useAsync(api.stats, [], { live: true });

  return (
    <div className="dh st">
      <div className="dh-head">
        <div>
          <span className="dh-eyebrow">Audience</span>
          <h1>Statistiques</h1>
          <p>Qui consulte votre profil, et comment.</p>
        </div>
      </div>

      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (() => {
        const week = sum(data.scans_par_jour.slice(-7));
        const lastWeek = sum(data.scans_par_jour.slice(-14, -7));
        const best = data.scans_par_jour.reduce((a, b) => (b.count > a.count ? b : a), data.scans_par_jour[0] ?? { date: '', count: 0 });
        return (
          <>
            <div className="st-band">
              <div className="st-kpi is-hero"><span>Visites au total</span><b>{data.total.toLocaleString('fr-FR')}</b><small>depuis la création du profil</small></div>
              <div className="st-kpi"><span>30 derniers jours</span><b>{data.mois}</b><small>≈ {(data.mois / 30).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} par jour</small></div>
              <div className="st-kpi"><span>7 derniers jours</span><b>{week}</b><small><Trend now={week} before={lastWeek} /></small></div>
              <div className="st-kpi"><span>Aujourd'hui</span><b>{data.aujourd_hui}</b><small>depuis minuit</small></div>
            </div>

            <section className="fl-surface st-main" aria-label="Détail des visites">
              {data.total === 0 ? (
                <div className="st-empty">
                  <span className="st-empty-i"><DbIcon name="chart" /></span>
                  <b>Vos statistiques apparaîtront ici</b>
                  <p>Dès la première visite de votre page ou le premier scan de votre QR code.</p>
                  <Link className="dh-btn dh-btn-primary" to="/app/qrcode"><DbIcon name="qr" />Partager mon QR code</Link>
                </div>
              ) : (
                <>
                  <div className="st-chart-h">
                    <h2>Visites par jour</h2>
                    {best.count > 0 && <span className="st-best">Meilleur jour : <b>{best.date}</b> · {best.count}</span>}
                  </div>
                  <ul className="st-keys" aria-label="Provenance des visites">
                    {SOURCES.filter((src) => data.par_source[src.key] > 0).map((src) => (
                      <li key={src.key}>
                        <i style={{ background: src.color }} />{src.label}
                        <b>{data.par_source[src.key]}</b>
                        <small>{Math.round((data.par_source[src.key] / data.total) * 100)} %</small>
                      </li>
                    ))}
                  </ul>
                  <SourcesChart stats={data} />
                </>
              )}
            </section>
          </>
        );
      })()}
    </div>
  );
}
