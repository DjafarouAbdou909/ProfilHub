import { useRef, useState, type KeyboardEvent } from 'react';

import { delay } from './style';

const QUESTIONS = [
  { q: "C'est quoi ProfilHub ?", a: 'ProfilHub vous permet de créer une page professionnelle et de la partager grâce à un QR code. Les recruteurs y retrouvent votre profil et votre CV, sans papier.' },
  { q: 'Est-ce gratuit ?', a: 'Oui, créer votre profil est gratuit et prend environ deux minutes.' },
  { q: 'Où trouver mon QR code ?', a: "Il est généré dès votre inscription. Vous pouvez le télécharger en PNG ou en SVG pour l'imprimer sur un badge ou l'afficher sur votre téléphone." },
  { q: 'Puis-je ajouter mon CV ?', a: 'Oui, importez votre CV au format PDF. Les recruteurs peuvent le consulter et le télécharger depuis votre profil.' },
  { q: 'Saurai-je qui consulte mon profil ?', a: 'Vous suivez le nombre de consultations dans vos statistiques, et vous recevez un email à chaque nouvelle visite. Les recruteurs peuvent aussi vous laisser leurs coordonnées.' },
  { q: 'Comment partager mon profil ?', a: 'Montrez votre QR code, ou partagez votre lien en un clic sur WhatsApp et LinkedIn, ou copiez-le où vous voulez.' },
];

/** Accordion with one open answer; arrow keys, Home and End move between questions. */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: QUESTIONS.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    buttons.current[(target + QUESTIONS.length) % QUESTIONS.length]?.focus();
  };

  return (
    <div className="lp-faq-list lp-rv" style={delay(80)}>
      {QUESTIONS.map(({ q, a }, i) => (
        <div key={q} className={`lp-q${open === i ? ' is-open' : ''}`}>
          <h3>
            <button
              ref={(el) => { buttons.current[i] = el; }}
              type="button"
              id={`lp-q${i}`}
              aria-expanded={open === i}
              aria-controls={`lp-a${i}`}
              onClick={() => setOpen(open === i ? null : i)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {q}
              <span className="lp-pm" aria-hidden="true" />
            </button>
          </h3>
          <div className="lp-ans" id={`lp-a${i}`} role="region" aria-labelledby={`lp-q${i}`}>
            <div><p>{a}</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}
