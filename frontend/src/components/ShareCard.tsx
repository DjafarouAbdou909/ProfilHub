import type { Me } from '../types';
import { Icon } from './Icon';
import { Card, CopyButton } from './ui';

export function ShareCard({ me }: { me: Me }) {
  const text = encodeURIComponent(`Découvrez mon profil sur ProfilHub : ${me.profile_url}`);
  return (
    <Card title="Partager mon profil">
      <div className="share-url">
        <Icon name="link" size={15} />
        <span>{me.profile_url}</span>
      </div>
      <div className="share-actions">
        <CopyButton text={me.profile_url} label="Copier le lien" className="btn btn-primary btn-sm" />
        <a className="btn btn-ghost btn-sm" href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener">
          WhatsApp
        </a>
        <a
          className="btn btn-ghost btn-sm"
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(me.profile_url)}`}
          target="_blank"
          rel="noopener"
        >
          LinkedIn
        </a>
      </div>
    </Card>
  );
}
