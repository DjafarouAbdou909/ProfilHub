import { useState } from 'react';
import { Link } from 'react-router';

import { api } from '../api';
import { BarChart } from '../components/BarChart';
import { DbIcon, type DbIconName } from '../components/layout/icons';
import { ErrorBox, formatDateTime, Spinner } from '../components/ui';
import type { ScanSource, Stats } from '../types';
import { useAsync } from '../useAsync';
import './dashboard.css';
import './flat.css';
import './stats.css';

const SOURCES: { key: ScanSource; label: string; icon: DbIconName; from: string }[] = [
  { key: 'qr', label: 'QR code', icon: 'qr', from: 'de votre QR code' },
  { key: 'direct', label: 'Lien direct', icon: 'link', from: "d'un lien direct" },
  { key: 'event', label: 'Événement', icon: 'cal', from: "d'un QR d'événement" },
];

const sum = (days: Stats['scans_par_jour']) => days.reduce((total, d) => total + d.count, 0);
const RELATIVE = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });

function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'à l’instant';
  if (minutes < 60) return RELATIVE.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return RELATIVE.format(-hours, 'hour');
  return RELATIVE.format(-Math.round(hours / 24), 'day');
}

function Trend({ now, before }: { now: number; before: number }) {
  const diff = now - before;
  if (diff === 0) return <span className="st-trend">= semaine précédente</span>;
  return (
    <span className={`st-trend ${diff > 0 ? 'is-up' : 'is-down'}`}>
      {diff > 0 ? '+' : '−'}{Math.abs(diff)} vs semaine précédente
    </span>
  );
}

export default function StatsPage() {
  const { data, error, loading, reload } = useAsync(api.stats, [], { live: true });
  const [series, setSeries] = useState<'all' | 'qr'>('all');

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
        const points = series === 'all' ? data.scans_par_jour : data.qr_par_jour;
        const best = points.reduce((a, b) => (b.count > a.count ? b : a), points[0] ?? { date: '', count: 0 });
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
                    <div className="st-seg" role="radiogroup" aria-label="Série affichée">
                      <button type="button" role="radio" aria-checked={series === 'all'} onClick={() => setSeries('all')}>Toutes</button>
                      <button type="button" role="radio" aria-checked={series === 'qr'} onClick={() => setSeries('qr')}>QR code</button>
                    </div>
                    {best.count > 0 && <span className="st-best">Meilleur jour : <b>{best.date}</b> · {best.count}</span>}
                  </div>
                  <BarChart points={points} label={series === 'all' ? 'Visites par jour sur 30 jours' : 'Scans du QR code par jour sur 30 jours'}
                    unit={series === 'all' ? 'visite' : 'scan'} />

                  <div className="st-split">
                    <div>
                      <h2>Provenance</h2>
                      {(() => {
                        const top = SOURCES.reduce((a, b) => (data.par_source[b.key] > data.par_source[a.key] ? b : a));
                        const share = Math.round((data.par_source[top.key] / data.total) * 100);
                        return (
                          <p className="st-insight">
                            {share === 100 ? 'Toutes vos visites viennent' : `${share} % de vos visites viennent`} <b>{top.from}</b>.
                          </p>
                        );
                      })()}
                      <div className="st-stack" role="img"
                        aria-label={SOURCES.map((s) => `${s.label} : ${data.par_source[s.key]}`).join(', ')}>
                        {SOURCES.map(({ key }) => data.par_source[key] > 0 && (
                          <i key={key} className={`is-${key}`} style={{ flexGrow: data.par_source[key] }} />
                        ))}
                      </div>
                      <ul className="st-legend">
                        {SOURCES.map(({ key, label }) => {
                          const count = data.par_source[key];
                          return (
                            <li key={key} className={count ? undefined : 'is-zero'}>
                              <i className={`is-${key}`} />{label}
                              <b>{count}</b><small>{Math.round((count / data.total) * 100)} %</small>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div>
                      <h2>Dernières visites</h2>
                      <ul className="st-recent">
                        {data.derniers.slice(0, 6).map((scan, i) => {
                          const source = SOURCES.find((s) => s.key === scan.source) ?? SOURCES[1];
                          return (
                            <li key={`${scan.created_at}-${i}`}>
                              <span className={`st-src is-${scan.source}`}><DbIcon name={source.icon} /></span>
                              <span className="st-recent-tx">{source.label}{scan.event && <em> · {scan.event}</em>}</span>
                              <time dateTime={scan.created_at} title={formatDateTime(scan.created_at)}>{ago(scan.created_at)}</time>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </section>
          </>
        );
      })()}
    </div>
  );
}
