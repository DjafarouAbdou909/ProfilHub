import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { api } from '../api';
import { DbIcon } from '../components/layout/icons';
import { ModuleField } from '../components/ModuleField';
import { VerifyBanner } from '../components/VerifyBanner';
import { ErrorBox, formatDateTime, Spinner } from '../components/ui';
import { useApp, useMe } from '../context';
import type { Visitor } from '../types';
import { useAsync } from '../useAsync';
import './dashboard.css';
import './flat.css';
import { WhatsAppIcon } from '../components/BrandIcons';

const initials = (name: string) => name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
const SEARCH_FROM = 6;
const NEW_FOR_MS = 48 * 3600 * 1000;
const AVATAR_TONES = [['#2f6bff', '#6e4bff'], ['#0ea5e9', '#2563eb'], ['#12b886', '#0a7b59'], ['#f59e0b', '#ea580c'], ['#ec4899', '#8b5cf6']];
const RELATIVE = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });

function tone(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = AVATAR_TONES[h % AVATAR_TONES.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'à l’instant';
  if (minutes < 60) return RELATIVE.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return RELATIVE.format(-hours, 'hour');
  return RELATIVE.format(-Math.round(hours / 24), 'day');
}

/** CSV for spreadsheets (Excel reads the BOM as UTF-8). */
function exportCsv(visitors: Visitor[]) {
  const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    ['Nom', 'Téléphone', 'Email', 'Message', 'Date'],
    ...visitors.map((v) => [v.nom, v.telephone, v.email ?? '', v.message, formatDateTime(v.created_at)]),
  ];
  const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'visiteurs-profilhub.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

const STEPS = [
  'Un recruteur ouvre votre page ou scanne votre QR code.',
  'Il laisse son nom et son téléphone ou son email en quelques secondes.',
  'Vous êtes prévenu et le rappelez, par exemple sur WhatsApp.',
];

function EmptyVisitors({ onCopy }: { onCopy: () => void }) {
  const me = useMe();
  const share = encodeURIComponent(`Découvrez mon profil professionnel : ${me.profile_url}`);
  return (
    <>
      <section className="vs-hero" aria-labelledby="vs-empty-t">
        <ModuleField className="vs-hero-art" seed={me.username} cols={44} rows={26} density={0.62} />
        <div className="vs-hero-tx">
          <span className="vs-kicker"><i />En attente du premier contact</span>
          <h2 id="vs-empty-t">Vos futurs contacts arriveront ici.</h2>
          <p>
            Chaque personne qui laisse ses coordonnées sur votre page apparaît dans cette liste, avec de quoi la rappeler
            en un geste.{me.email_verified && ' Vous êtes aussi prévenu par email.'}
          </p>
          {me.email_verified ? (
            <div className="vs-hero-actions">
              <button type="button" className="vs-btn is-light" onClick={onCopy}><DbIcon name="copy" />Copier mon lien</button>
              <a className="vs-btn is-wa" href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener">
                <WhatsAppIcon />Partager sur WhatsApp
              </a>
              <Link className="vs-btn is-ghost" to="/app/qrcode"><DbIcon name="qr" />Mon QR code</Link>
            </div>
          ) : (
            <p className="vs-hero-note">Confirmez votre adresse email pour publier votre page et recevoir vos premiers contacts.</p>
          )}
        </div>
        <div className="vs-preview" aria-hidden="true">
          <span className="vs-preview-tag">Aperçu</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className={`vs-ghost${i === 0 ? ' is-new' : ''}`} style={{ ['--d' as string]: `${i * 0.12}s` }}>
              <span className="vs-ghost-av" />
              <span className="vs-ghost-lines"><i /><i /></span>
              {i === 0 ? <span className="vs-ghost-new">Nouveau</span> : <span className="vs-ghost-acts"><i /><i /></span>}
            </div>
          ))}
        </div>
      </section>

      <ol className="vs-steps">
        {STEPS.map((step, i) => (
          <li key={step}><b>{String(i + 1).padStart(2, '0')}</b><span>{step}</span></li>
        ))}
      </ol>
    </>
  );
}

export default function VisitorsPage() {
  const me = useMe();
  const { notify } = useApp();
  const { data, error, loading, reload } = useAsync(api.visitors, [], { live: true });
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data || !q) return data?.results ?? [];
    return data.results.filter((v) => [v.nom, v.telephone, v.email ?? '', v.message].some((f) => f.toLowerCase().includes(q)));
  }, [data, query]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(me.profile_url);
      notify('Lien de votre page copié');
    } catch {
      window.prompt('Copiez le lien :', me.profile_url);
    }
  };

  return (
    <div className="dh">
      <div className="dh-head">
        <div>
          <span className="dh-eyebrow">Audience</span>
          <h1>Visiteurs</h1>
          <p>
            {data && data.results.length > 0
              ? <>{plural(data.counts.total, 'contact', 'contacts')} à rappeler{data.counts.semaine > 0 && <>, dont <b className="vs-hl">{data.counts.semaine} cette semaine</b></>}.</>
              : 'Les personnes qui vous ont laissé leurs coordonnées.'}
          </p>
        </div>
        {data && data.results.length > 0 && (
          <div className="dh-head-actions">
            <button type="button" className="dh-btn dh-btn-secondary" onClick={() => exportCsv(shown)}>
              <DbIcon name="down" />Exporter{query ? ` (${shown.length})` : ''}
            </button>
          </div>
        )}
      </div>

      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.results.length === 0 && <><VerifyBanner /><EmptyVisitors onCopy={copyLink} /></>}
      {data && data.results.length > 0 && (
        <>
          <div className="fl-surface">
            {data.results.length >= SEARCH_FROM && (
              <div className="fl-bar">
                <label className="fl-search">
                  <DbIcon name="search" />
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher un nom, un numéro, un email" aria-label="Rechercher un visiteur" />
                </label>
              </div>
            )}
            {shown.length === 0 ? (
              <p className="vs-none">Aucun visiteur ne correspond à « {query} ».</p>
            ) : (
              <ul className="vs-list">
                {shown.map((v) => (
                  <li key={v.id} className="vs-row">
                    <span className="vs-av" aria-hidden="true" style={{ background: tone(v.nom) }}>{initials(v.nom)}</span>
                    <div className="vs-main">
                      <div className="vs-name">
                        <b>{v.nom}</b>
                        {Date.now() - new Date(v.created_at).getTime() < NEW_FOR_MS && <span className="vs-new">Nouveau</span>}
                        <time dateTime={v.created_at} title={formatDateTime(v.created_at)}>{ago(v.created_at)}</time>
                      </div>
                      <div className="vs-contact">
                        {v.telephone && <a href={`tel:${v.telephone.replace(/[^\d+]/g, '')}`}><DbIcon name="phone" />{v.telephone}</a>}
                        {v.email && <a href={`mailto:${v.email}`}><DbIcon name="mail" />{v.email}</a>}
                      </div>
                      {v.message && <p className="vs-msg">{v.message}</p>}
                    </div>
                    <div className="vs-actions">
                      {v.telephone_wa ? (
                        <a className="vs-wa-btn" href={`https://wa.me/${v.telephone_wa}`} target="_blank" rel="noopener"
                          aria-label={`Écrire à ${v.nom} sur WhatsApp`}><WhatsAppIcon />WhatsApp</a>
                      ) : v.email && (
                        <a className="vs-wa-btn is-mail" href={`mailto:${v.email}`} aria-label={`Écrire à ${v.nom}`}><DbIcon name="mail" />Écrire</a>
                      )}
                      {v.telephone && (
                        <a className="vs-act" href={`tel:${v.telephone.replace(/[^\d+]/g, '')}`} aria-label={`Appeler ${v.nom}`} title="Appeler">
                          <DbIcon name="phone" />
                        </a>
                      )}
                      {v.email && v.telephone_wa && (
                        <a className="vs-act" href={`mailto:${v.email}`} aria-label={`Écrire à ${v.nom}`} title="Email"><DbIcon name="mail" /></a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {query.trim() && <p className="fl-foot">{plural(shown.length, 'visiteur affiché', 'visiteurs affichés')}</p>}
        </>
      )}
    </div>
  );
}
