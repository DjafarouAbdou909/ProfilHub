import { Icon } from '../components/Icon';
import { Card, CopyButton, PageHeader } from '../components/ui';
import { VerifyBanner } from '../components/VerifyBanner';
import { DbIcon } from '../components/layout/icons';
import { useMe } from '../context';

const TIPS = [
  { title: 'Badge de conférence', text: "Imprimez le PNG sur votre badge : il suffit d'un scan pour voir votre profil." },
  { title: 'Carte de visite', text: 'Utilisez le SVG pour un rendu net à toutes les tailles.' },
  { title: 'CV papier', text: 'Ajoutez-le en haut de votre CV pour renvoyer vers votre version en ligne.' },
  { title: 'Toujours à jour', text: 'Le QR code pointe vers votre page : modifiez votre profil, il reste valide.' },
];

function printQr(src: string) {
  const win = window.open('', '_blank');
  if (!win) return;
  const img = win.document.createElement('img');
  img.src = src;
  img.style.width = '320px';
  img.onload = () => {
    win.focus();
    win.print();
  };
  win.document.body.appendChild(img);
}

export default function QRCodePage() {
  const me = useMe();
  return (
    <>
      <PageHeader title="Mon QR code" subtitle="Partagez-le sur vos badges, cartes de visite et CV papier." />
      <VerifyBanner />
      <div className="grid-2">
        {me.email_verified ? <Card className="qr-card">
          <span className="pill pill-green"><span className="dot" /> QR actif</span>
          <img className="qr-large" src={me.urls.qr_image} alt="Mon QR code" width={240} height={240} />
          <div className="qr-target">
            <span>{me.qr_target_url}</span>
            <CopyButton text={me.profile_url} label="Copier le lien" />
          </div>
          <div className="qr-actions">
            <a className="btn btn-primary" href={me.urls.qr_png}><Icon name="download" size={16} /> PNG</a>
            <a className="btn btn-ghost" href={me.urls.qr_svg}><Icon name="download" size={16} /> SVG</a>
            <button type="button" className="btn btn-ghost" onClick={() => printQr(me.urls.qr_image)}>
              <Icon name="printer" size={16} /> Imprimer
            </button>
          </div>
        </Card> : (
          <Card className="qr-card qr-card-locked">
            <span className="qr-lock-art" aria-hidden="true"><DbIcon name="lock" /></span>
            <span className="pill pill-amber">QR verrouillé</span>
            <p className="qr-locked">Votre QR code s'activera dès que votre adresse email sera confirmée. Il mènera alors vers votre page publique.</p>
          </Card>
        )}
        <Card title="Comment l'utiliser">
          <ul className="tips">
            {TIPS.map((tip) => (
              <li key={tip.title}>
                <Icon name="check" size={16} />
                <div>
                  <strong>{tip.title}</strong>
                  <p>{tip.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <a className="btn btn-ghost btn-block" href={me.urls.vcard}>
            <Icon name="user" size={16} /> Télécharger ma vCard
          </a>
        </Card>
      </div>
    </>
  );
}
