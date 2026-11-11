import { useEffect, useRef, useState } from 'react';

import { DbIcon, type DbIconName } from '../../components/layout/icons';
import type { Stats } from '../../types';
import { rise } from './rise';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Count from the displayed number (0 at first) to `value` with an ease-out curve. */
function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const displayed = useRef(0);
  useEffect(() => {
    const start = displayed.current;
    const show = (n: number) => {
      displayed.current = n;
      setShown(n);
    };
    if (start === value || prefersReducedMotion()) {
      show(value);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - began) / 900);
      show(Math.round(start + (value - start) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Sparkline of a daily series; a dashed baseline when there is no activity. */
function Sparkline({ series }: { series: number[] }) {
  if (series.length < 2 || !series.some((v) => v > 0)) {
    return (
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
        <line className="dh-spark-base" x1="1" y1="26" x2="99" y2="26" vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }
  const max = Math.max(...series);
  const points = series.map((v, i) => [(i / (series.length - 1)) * 98 + 1, 26 - (v / max) * 22]);
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <path className="dh-spark-area" d={`${d} L99 30 L1 30Z`} />
      <path className="dh-spark-line" d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

interface KpiProps {
  label: string;
  icon: DbIconName;
  value: number;
  series: number[];
  hint: string;
  empty: string;
  hero?: boolean;
  index: number;
}

function Kpi({ label, icon, value, series, hint, empty, hero, index }: KpiProps) {
  const shown = useCountUp(value);
  return (
    <article className={`dh-kpi dh-rise${hero ? ' is-hero' : ''}`} style={rise(index)}>
      <div className="dh-kpi-top">
        <span className="dh-kpi-l">{label}</span>
        <span className="dh-kpi-i"><DbIcon name={icon} /></span>
      </div>
      <div className="dh-kpi-v">{shown.toLocaleString('fr-FR')}</div>
      <div className="dh-kpi-f">
        <Sparkline series={series} />
        <small>{value > 0 ? hint : empty}</small>
      </div>
    </article>
  );
}

const counts = (days: Stats['scans_par_jour']) => days.map((d) => d.count);

export function Kpis({ stats, startIndex }: { stats: Stats | null; startIndex: number }) {
  const daily = stats ? counts(stats.scans_par_jour) : [];
  const kpis: Omit<KpiProps, 'index'>[] = [
    { label: 'Vues totales', icon: 'eye', value: stats?.total ?? 0, series: daily,
      hint: 'Depuis la création du profil', empty: "Aucune vue pour l'instant", hero: true },
    { label: "Aujourd'hui", icon: 'cal', value: stats?.aujourd_hui ?? 0, series: [],
      hint: 'Visites du jour', empty: "Aucune visite aujourd'hui" },
    { label: '7 derniers jours', icon: 'trend', value: stats?.semaine ?? 0, series: daily.slice(-7),
      hint: 'Série quotidienne', empty: 'Aucune visite cette semaine' },
    { label: 'Scans QR', icon: 'qr', value: stats?.par_source.qr ?? 0, series: stats ? counts(stats.qr_par_jour) : [],
      hint: 'Ouvertures via le QR code', empty: 'Aucun scan pour l’instant' },
  ];
  return (
    <section className="dh-kpis" aria-label="Statistiques de consultation">
      {kpis.map((kpi, i) => <Kpi key={kpi.label} {...kpi} index={startIndex + i} />)}
    </section>
  );
}
