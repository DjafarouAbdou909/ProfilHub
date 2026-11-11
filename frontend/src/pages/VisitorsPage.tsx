import { useMemo, useState } from 'react';

import { api } from '../api';
import { DbIcon } from '../components/layout/icons';
import { ErrorBox, formatDateTime, Spinner } from '../components/ui';
import { useApp, useMe } from '../context';
import type { Visitor } from '../types';
import { useAsync } from '../useAsync';
import './dashboard.css';
import './flat.css';

const initials = (name: string) => name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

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
          <p>Les personnes qui vous ont laissé leurs coordonnées.</p>
        </div>
      </div>

      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="fl-stats">
            <div className="fl-stat"><b>{data.counts.total}</b><span>{data.counts.total > 1 ? 'visiteurs' : 'visiteur'} au total</span></div>
            <div className="fl-stat"><b>{data.counts.semaine}</b><span>cette semaine</span></div>
            <div className="fl-stat"><b>{data.counts.avec_email}</b><span>avec email</span></div>
          </div>

          <div className="fl-surface">
            {data.results.length === 0 ? (
              <div className="fl-empty">
                <span className="fl-empty-i"><DbIcon name="users" /></span>
                <b>Aucun visiteur pour l'instant</b>
                <p>Quand quelqu'un laisse son nom et son téléphone sur votre page, il apparaît ici et vous êtes prévenu.</p>
                {me.email_verified && (
                  <button type="button" className="dh-btn dh-btn-primary" onClick={copyLink}><DbIcon name="copy" />Copier le lien de ma page</button>
                )}
              </div>
            ) : (
              <>
                <div className="fl-bar">
                  <label className="fl-search">
                    <DbIcon name="search" />
                    <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                      placeholder="Rechercher un nom, un numéro, un email" aria-label="Rechercher un visiteur" />
                  </label>
                  <button type="button" className="dh-btn dh-btn-secondary" onClick={() => exportCsv(shown)}>
                    <DbIcon name="down" />Exporter{query ? ` (${shown.length})` : ''}
                  </button>
                </div>
                {shown.length === 0 ? (
                  <p className="vs-none">Aucun visiteur ne correspond à « {query} ».</p>
                ) : (
                  <ul className="vs-list">
                    {shown.map((v) => (
                      <li key={v.id} className="vs-row">
                        <span className="vs-av" aria-hidden="true">{initials(v.nom)}</span>
                        <div className="vs-main">
                          <div className="vs-name"><b>{v.nom}</b><time dateTime={v.created_at}>{formatDateTime(v.created_at)}</time></div>
                          <div className="vs-contact">{[v.telephone, v.email].filter(Boolean).join(' · ')}</div>
                          {v.message && <p className="vs-msg">{v.message}</p>}
                        </div>
                        <div className="vs-actions">
                          {v.telephone_wa && (
                            <a className="vs-act is-wa" href={`https://wa.me/${v.telephone_wa}`} target="_blank" rel="noopener"
                              aria-label={`Écrire à ${v.nom} sur WhatsApp`} title="WhatsApp"><span className="vs-wa">W</span></a>
                          )}
                          <a className="vs-act" href={`tel:${v.telephone.replace(/[^\d+]/g, '')}`} aria-label={`Appeler ${v.nom}`} title="Appeler">
                            <DbIcon name="phone" />
                          </a>
                          {v.email && (
                            <a className="vs-act" href={`mailto:${v.email}`} aria-label={`Écrire à ${v.nom}`} title="Email"><DbIcon name="mail" /></a>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          {query.trim() && data.results.length > 0 && <p className="fl-foot">{plural(shown.length, 'visiteur affiché', 'visiteurs affichés')}</p>}
        </>
      )}
    </div>
  );
}
