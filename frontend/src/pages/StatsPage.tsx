import { useState } from 'react';
import { Link } from 'react-router';

import { api } from '../api';
import { BarChart } from '../components/BarChart';
import { DbIcon } from '../components/layout/icons';
import { ErrorBox, Spinner } from '../components/ui';
import type { ScanSource, Stats } from '../types';
import { useAsync } from '../useAsync';
import './dashboard.css';
import './flat.css';
import './stats.css';

const SOURCES: { key: ScanSource; label: string }[] = [
  { key: 'qr', label: 'QR code' },
  { key: 'direct', label: 'Lien direct' },
  { key: 'event', label: 'Événement' },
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

const CIRC = 2 * Math.PI * 46;

function Provenance({ stats }: { stats: Stats }) {
  const used = SOURCES.filter((s) => stats.par_source[s.key] > 0)
    .sort((a, b) => stats.par_source[b.key] - stats.par_source[a.key]);
  const unused = SOURCES.filter((s) => stats.par_source[s.key] === 0);
  const top = used[0];
  const pct = (key: ScanSource) => Math.round((stats.par_source[key] / stats.total) * 100);
  const gap = used.length > 1 ? 4 : 0;
  let offset = 0;

  return (
    <div>
      <h2>Provenance</h2>
      <div className="st-prov">
        <div className="st-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="46" className="st-ring-track" />
            {used.map((s) => {
              const length = (stats.par_source[s.key] / stats.total) * CIRC;
              const arc = (
                <circle key={s.key} cx="60" cy="60" r="46" className={`st-ring-seg is-${s.key}`}
                  strokeDasharray={`${Math.max(0, length - gap)} ${CIRC}`} strokeDashoffset={-offset} />
              );
              offset += length;
              return arc;
            })}
          </svg>
          <div className="st-ring-c"><b>{pct(top.key)}<small>%</small></b><span>{top.label}</span></div>
        </div>
        <ul className="st-prov-list">
          {used.map((s) => (
            <li key={s.key}>
              <i className={`is-${s.key}`} />
              <span>{s.label}</span>
              <b>{stats.par_source[s.key]}</b>
              <small>{pct(s.key)} %</small>
            </li>
          ))}
        </ul>
      </div>
      {unused.length > 0 && (
        <p className="st-prov-none">
          Aucune visite via {unused.map((s) => s.label.toLowerCase().replace('qr code', 'QR code')).join(' ni via ')} pour l'instant.
          {stats.par_source.qr === 0 && <> <Link to="/app/qrcode">Imprimer mon QR code</Link></>}
        </p>
      )}
    </div>
  );
}

const DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

function dayLabel(date: Date) {
  const today = new Date();
  const days = Math.round((new Date(today.toDateString()).getTime() - new Date(date.toDateString()).getTime()) / 86400000);
  if (days === 0) return "Aujourd'hui";
  if (days === 1) return 'Hier';
  const label = DAY.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function Recent({ scans }: { scans: Stats['derniers'] }) {
  const groups: { day: string; items: Stats['derniers'] }[] = [];
  for (const scan of scans.slice(0, 8)) {
    const day = dayLabel(new Date(scan.created_at));
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(scan);
    else groups.push({ day, items: [scan] });
  }
  return (
    <div>
      <h2>Dernières visites</h2>
      <div className="st-tl">
        {groups.map((group) => (
          <section key={group.day}>
            <h3>{group.day}</h3>
            <ul>
              {group.items.map((scan, i) => {
                const source = SOURCES.find((s) => s.key === scan.source) ?? SOURCES[1];
                return (
                  <li key={`${scan.created_at}-${i}`}>
                    <i className={`is-${scan.source}`} />
                    <span className="st-tl-tx">{source.label}{scan.event && <em> · {scan.event}</em>}</span>
                    <time dateTime={scan.created_at} title={ago(scan.created_at)}>{TIME.format(new Date(scan.created_at))}</time>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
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
                    <Provenance stats={data} />
                    <Recent scans={data.derniers} />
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
