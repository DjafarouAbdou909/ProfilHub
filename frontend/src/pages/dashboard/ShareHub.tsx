import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { LinkedInIcon, WhatsAppIcon } from '../../components/BrandIcons';
import { DbIcon } from '../../components/layout/icons';
import { useApp } from '../../context';
import { downloadIdCard, renderIdCard } from '../../idCard';
import type { Me } from '../../types';
import { rise } from './rise';

/** Live preview of the downloadable identity card, redrawn when the profile changes. */
function useCardPreview(me: Me) {
  const [src, setSrc] = useState<string | null>(null);
  const key = JSON.stringify([me.username, me.profile_url, me.urls.qr_image, me.profile]);
  useEffect(() => {
    if (!me.email_verified) return;
    let cancelled = false;
    renderIdCard(me).then((canvas) => { if (!cancelled) setSrc(canvas.toDataURL('image/png')); }).catch(() => undefined);
    return () => { cancelled = true; };
    // `key` captures every field drawn on the card.
  }, [key, me.email_verified]);
  return src;
}

export function ShareHub({ me, index }: { me: Me; index: number }) {
  const { notify } = useApp();
  const preview = useCardPreview(me);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = me.profile_url;
  const message = encodeURIComponent(`Découvrez mon profil sur ProfilHub : ${url}`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copiez le lien :', url);
    }
  };
  const download = async () => {
    setBusy(true);
    try {
      await downloadIdCard(me);
    } catch {
      notify('Téléchargement impossible. Réessayez.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="dh-card dh-c12 dh-hub dh-rise" style={rise(index)} aria-labelledby="dh-t-hub">
      <div className="dh-card-h">
        <h2 id="dh-t-hub">Ma carte ProfilHub</h2>
        <Link className="dh-lnk" to="/app/qrcode">QR code<DbIcon name="arrow" /></Link>
      </div>

      {me.email_verified ? (
        <div className="dh-hub-body">
          <div className="dh-hub-card">
            {preview
              ? <img src={preview} alt={`Carte ProfilHub de ${me.profile.display_name}, avec son QR code`} />
              : <span className="dh-hub-ph" aria-label="Préparation de la carte" />}
          </div>
          <div className="dh-hub-side">
          <p className="dh-hub-intro">Votre carte de visite numérique, avec votre QR code : à imprimer, à glisser dans un badge ou à envoyer.</p>
          <button type="button" className="dh-btn dh-btn-primary dh-hub-main" onClick={download} disabled={busy}>
            <DbIcon name="down" />{busy ? 'Préparation…' : 'Télécharger ma carte'}
          </button>
          <p className="dh-hub-alt">
            QR code seul :<a href={me.urls.qr_png} download>PNG</a><span aria-hidden="true">·</span><a href={me.urls.qr_svg} download>SVG</a>
          </p>

          <div className="dh-hub-bar">
            <DbIcon name="link" />
            <span className="dh-hub-url" title={url}>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
            <button type="button" className={`dh-hub-copy${copied ? ' is-done' : ''}`} onClick={copy}>
              <DbIcon name={copied ? 'check' : 'copy'} />{copied ? 'Copié' : 'Copier'}
            </button>
            <i className="dh-hub-sep" aria-hidden="true" />
            <a className="dh-hub-soc" href={`https://wa.me/?text=${message}`} target="_blank" rel="noopener"
              aria-label="Partager sur WhatsApp" title="WhatsApp"><WhatsAppIcon className="is-wa" /></a>
            <a className="dh-hub-soc" target="_blank" rel="noopener" aria-label="Partager sur LinkedIn" title="LinkedIn"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}><LinkedInIcon className="is-li" /></a>
          </div>
          </div>
        </div>
      ) : (
        <div className="dh-hub-locked">
          <span className="dh-qr-lock"><DbIcon name="lock" /></span>
          <p><b>Carte et QR code verrouillés.</b>Ils s'activent dès que votre adresse email est confirmée.</p>
        </div>
      )}
    </section>
  );
}
