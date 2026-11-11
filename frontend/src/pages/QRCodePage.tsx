import { useEffect, useState } from 'react';

import { api } from '../api';
import { DbIcon } from '../components/layout/icons';
import { VerifyBanner } from '../components/VerifyBanner';
import { useApp, useMe } from '../context';
import { useAsync } from '../useAsync';
import './dashboard.css';
import './flat.css';
import './qrcode.css';

// Same rule as the server: letters, digits, spaces, _ and -, 40 characters at most.
const EVENT = /^[\p{L}\p{N}_ -]{1,40}$/u;

const TIPS = [
  'Imprimez-le à 2 cm de côté au minimum, en noir sur fond blanc.',
  'PNG pour un badge ou un document, SVG pour un imprimeur : il reste net à toutes les tailles.',
  'Scannez-le avec votre téléphone avant de lancer une impression.',
  'Il reste valable quand vous modifiez votre profil.',
];

function withEvent(url: string, event: string) {
  return event ? `${url}?event=${encodeURIComponent(event)}` : url;
}

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function QRCodePage() {
  const me = useMe();
  const { notify } = useApp();
  const stats = useAsync(api.stats, [], { live: true });
  const [mode, setMode] = useState<'general' | 'event'>('general');
  const [eventName, setEventName] = useState('');

  const cleaned = eventName.trim().replace(/\s+/g, ' ');
  const eventValid = EVENT.test(cleaned);
  const event = mode === 'event' && eventValid ? cleaned : '';
  const previewEvent = useDebounced(event, 350);
  const blocked = mode === 'event' && !eventValid;
  const target = event ? `${me.qr_target_url}&event=${encodeURIComponent(event).replace(/%20/g, '+')}` : me.qr_target_url;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(target);
      notify('Lien copié dans le presse-papiers');
    } catch {
      window.prompt('Copiez le lien :', target);
    }
  };

  const qrScans = stats.data ? stats.data.par_source.qr + stats.data.par_source.event : null;
  const week = stats.data ? stats.data.qr_par_jour.slice(-7).reduce((sum, d) => sum + d.count, 0) : null;
  const lastScan = stats.data?.derniers.find((s) => s.source !== 'direct');

  return (
    <div className="dh qp">
      <div className="dh-head">
        <div>
          <span className="dh-eyebrow">Partage</span>
          <h1>Mon QR code</h1>
          <p>Sur un badge, une carte de visite ou un CV papier : un scan suffit pour ouvrir votre page.</p>
        </div>
      </div>

      <VerifyBanner />

      {!me.email_verified ? (
        <div className="fl-surface fl-empty">
          <span className="qp-locked" aria-hidden="true"><DbIcon name="lock" /></span>
          <b>QR code verrouillé</b>
          <p>Il s'activera dès que votre adresse email sera confirmée et mènera alors vers votre page publique.</p>
        </div>
      ) : (
        <>
          <div className="fl-stats">
            <div className="fl-stat"><b>{qrScans ?? '–'}</b><span>scans au total</span></div>
            <div className="fl-stat"><b>{week ?? '–'}</b><span>ces 7 derniers jours</span></div>
            <div className="fl-stat">
              <b className="qp-last">{lastScan ? new Date(lastScan.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '–'}</b>
              <span>dernier scan{lastScan?.event ? ` · ${lastScan.event}` : ''}</span>
            </div>
          </div>

          <div className="fl-surface qp-main">
            <div className="qp-stage">
              <div className="qp-frame">
                <i className="dh-corner tl" /><i className="dh-corner tr" /><i className="dh-corner bl" /><i className="dh-corner br" />
                <img src={withEvent(me.urls.qr_image, previewEvent)} alt="Mon QR code" width={220} height={220} />
              </div>
              <div className="qp-link">
                <span title={target}>{target.replace(/^https?:\/\//, '')}</span>
                <button type="button" className="qp-copy" onClick={copyLink} aria-label="Copier le lien du QR code"><DbIcon name="copy" /></button>
              </div>
            </div>

            <div className="qp-side">
              <div className="qp-block">
                <span className="qp-label" id="qp-kind">Type de QR code</span>
                <div className="qp-seg" role="radiogroup" aria-labelledby="qp-kind">
                  <button type="button" role="radio" aria-checked={mode === 'general'} onClick={() => setMode('general')}>Lien de ma page</button>
                  <button type="button" role="radio" aria-checked={mode === 'event'} onClick={() => setMode('event')}>Pour un événement</button>
                </div>
                {mode === 'event' && (
                  <div className={`qp-event${cleaned && !eventValid ? ' is-error' : ''}`}>
                    <input value={eventName} onChange={(e) => setEventName(e.target.value)} maxLength={40} autoFocus
                      placeholder="Ex. Salon Tech Abidjan 2026" aria-label="Nom de l'événement" aria-describedby="qp-event-help" />
                    <p id="qp-event-help">
                      {cleaned && !eventValid
                        ? 'Lettres, chiffres, espaces et tirets uniquement.'
                        : 'Les scans de ce QR code apparaîtront sous ce nom dans vos statistiques.'}
                    </p>
                  </div>
                )}
              </div>

              <div className="qp-block">
                <span className="qp-label">Télécharger</span>
                <div className="qp-actions">
                  <a className={`dh-btn dh-btn-primary${blocked ? ' is-off' : ''}`} href={withEvent(me.urls.qr_png, event)} download
                    aria-disabled={blocked}><DbIcon name="down" />PNG</a>
                  <a className={`dh-btn dh-btn-secondary${blocked ? ' is-off' : ''}`} href={withEvent(me.urls.qr_svg, event)} download
                    aria-disabled={blocked}><DbIcon name="down" />SVG</a>
                  <button type="button" className="dh-btn dh-btn-secondary" onClick={() => window.print()} disabled={blocked}>
                    <DbIcon name="printer" />Imprimer une carte
                  </button>
                </div>
              </div>

              <ul className="qp-tips">
                {TIPS.map((tip) => <li key={tip}><DbIcon name="check" />{tip}</li>)}
              </ul>
            </div>
          </div>

          {/* Printed instead of the page: a business card sized for cutting out. */}
          <div className="qp-print" aria-hidden="true">
            <div className="qp-card">
              <img src={withEvent(me.urls.qr_image, event)} alt="" />
              <div>
                <strong>{me.profile.display_name}</strong>
                {me.profile.poste && <span>{me.profile.poste}</span>}
                <em>Scannez pour voir mon profil</em>
                <small>{me.profile_url.replace(/^https?:\/\//, '')}</small>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
