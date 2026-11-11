import { useState } from 'react';

import { DbIcon } from '../../components/layout/icons';
import { useApp } from '../../context';
import type { Me } from '../../types';
import { rise } from './rise';
import { LinkedInIcon, WhatsAppIcon } from '../../components/BrandIcons';

export function ShareCard({ me, index }: { me: Me; index: number }) {
  const { notify } = useApp();
  const [copied, setCopied] = useState(false);
  const url = me.profile_url;
  const message = encodeURIComponent(`Découvrez mon profil sur ProfilHub : ${url}`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify('Lien copié dans le presse-papiers');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copiez le lien :', url);
    }
  };

  return (
    <section className="dh-card dh-c12 dh-share dh-rise" style={rise(index)} aria-labelledby="dh-t-share">
      <div>
        <h2 id="dh-t-share">Partager mon profil</h2>
        <p className="dh-share-sub">Envoyez votre page là où se trouvent vos contacts.</p>
      </div>
      <div className="dh-share-ctrl">
        <div className="dh-linkbox"><DbIcon name="link" /><span>{url.replace(/^https?:\/\//, '')}</span></div>
        <button type="button" className={`dh-btn dh-share-btn ${copied ? 'is-done' : 'dh-btn-primary'}`} onClick={copy}>
          <DbIcon name={copied ? 'check' : 'copy'} /><span>{copied ? 'Lien copié' : 'Copier le lien'}</span>
        </button>
        <a className="dh-btn dh-btn-secondary dh-soc" href={`https://wa.me/?text=${message}`} target="_blank" rel="noopener"
          aria-label="Partager sur WhatsApp">
          <WhatsAppIcon className="is-wa" /><span className="dh-soc-t">WhatsApp</span>
        </a>
        <a className="dh-btn dh-btn-secondary dh-soc" target="_blank" rel="noopener" aria-label="Partager sur LinkedIn"
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}>
          <LinkedInIcon className="is-li" /><span className="dh-soc-t">LinkedIn</span>
        </a>
      </div>
    </section>
  );
}
