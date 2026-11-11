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
  const url = me.profile_url;
  const message = encodeURIComponent(`Découvrez mon profil sur ProfilHub : ${url}`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify('Lien copié dans le presse-papiers');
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
    <section className="dh-card dh-c5 dh-hub dh-rise" style={rise(index)} aria-labelledby="dh-t-hub">
      <div className="dh-card-h">
        <h2 id="dh-t-hub">Ma carte ProfilHub</h2>
        <Link className="dh-lnk" to="/app/qrcode">QR code<DbIcon name="arrow" /></Link>
      </div>

      {me.email_verified ? (
        <>
          <div className="dh-hub-card">
            {preview
              ? <img src={preview} alt={`Carte ProfilHub de ${me.profile.display_name}, avec son QR code`} />
              : <span className="dh-hub-ph" aria-label="Préparation de la carte" />}
          </div>
          <div className="dh-hub-dl">
            <button type="button" className="dh-btn dh-btn-primary" onClick={download} disabled={busy}>
              <DbIcon name="down" />{busy ? 'Préparation…' : 'Télécharger ma carte'}
            </button>
            <a className="dh-btn dh-btn-secondary" href={me.urls.qr_png} download title="QR code seul, en PNG">QR PNG</a>
            <a className="dh-btn dh-btn-secondary" href={me.urls.qr_svg} download title="QR code seul, en SVG">SVG</a>
          </div>

          <div className="dh-hub-share">
            <div className="dh-linkbox"><DbIcon name="link" /><span>{url.replace(/^https?:\/\//, '')}</span>
              <button type="button" className="dh-hub-copy" onClick={copy} aria-label="Copier le lien"><DbIcon name="copy" /></button>
            </div>
            <a className="dh-btn dh-btn-secondary dh-soc" href={`https://wa.me/?text=${message}`} target="_blank" rel="noopener"
              aria-label="Partager sur WhatsApp"><WhatsAppIcon className="is-wa" /></a>
            <a className="dh-btn dh-btn-secondary dh-soc" target="_blank" rel="noopener" aria-label="Partager sur LinkedIn"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}><LinkedInIcon className="is-li" /></a>
          </div>
        </>
      ) : (
        <div className="dh-hub-locked">
          <span className="dh-qr-lock"><DbIcon name="lock" /></span>
          <p><b>Carte et QR code verrouillés.</b>Ils s'activent dès que votre adresse email est confirmée.</p>
        </div>
      )}
    </section>
  );
}
