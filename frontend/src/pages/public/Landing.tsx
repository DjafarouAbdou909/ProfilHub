import { useRef, useState } from 'react';
import { Link } from 'react-router';

import { Faq } from './landing/Faq';
import {
  Arrow, Bell, Chart, Check, Cross, Doc, Download, LogoMark, Qr, Share, Users,
} from './landing/icons';
import { LandingNav } from './landing/LandingNav';
import { QrPattern } from './landing/QrPattern';
import { bar, delay } from './landing/style';
import { useReveal } from './landing/useReveal';
import './landing/landing.css';
import { ModuleField } from '../../components/ModuleField';
import { GitHubIcon, LinkedInIcon, LinkedInMark, WhatsAppIcon } from '../../components/BrandIcons';
import { DbIcon } from '../../components/layout/icons';

const DEMO_LINK = 'profilhub/amara-kone';

function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="hero-title">
      <ModuleField className="lp-hero-art" seed="ProfilHub" cols={80} rows={44} tone="light" density={0.55} />
      <div className="lp-wrap lp-hero-in">
        <div>
          <h1 id="hero-title">Votre identité pro, <em>à un scan</em> d'ici.</h1>
          <p className="lp-lede">
            Remplacez votre CV papier par une page professionnelle. Partagez-la en un instant lors de salons,
            hackathons et entretiens.
          </p>
          <div className="lp-hero-cta">
            <Link className="lp-btn lp-btn-primary lp-btn-lg" to="/auth/inscription">Créer mon profil <Arrow /></Link>
            <a className="lp-btn lp-btn-ghost lp-btn-lg" href="#comment">Découvrir ProfilHub</a>
          </div>
          <div className="lp-trust">
            <span><Check />QR code généré dès l'inscription</span>
            <span><Check />CV en PDF téléchargeable</span>
          </div>
        </div>

        <div className="lp-stage-box" aria-hidden="true">
          <div className="lp-stage">
            <div className="lp-phone">
              <div className="lp-screen">
                <div className="lp-notch" />
                <div className="lp-status"><span>9:41</span><span>●●●</span></div>
                <div className="lp-cover"><ModuleField seed="Amara Koné" cols={28} rows={13} density={0.8} /></div>
                <div className="lp-p-body">
                  <div className="lp-avatar">AK</div>
                  <div className="lp-p-name">Amara Koné</div>
                  <div className="lp-p-role">Analyste de données · Abidjan</div>
                  <p className="lp-p-bio">Étudiante en data science. J'aime transformer des données brutes en décisions claires.</p>
                  <div className="lp-p-actions"><span className="is-primary">Télécharger le CV</span><span className="is-ghost">Me contacter</span></div>
                  <div className="lp-p-h">Liens</div>
                  <div className="lp-p-links">
                    <div><i className="lp-li"><LinkedInMark /></i><span><b>LinkedIn</b><small>linkedin.com/in/amara-kone</small></span></div>
                    <div><i className="lp-gh"><GitHubIcon /></i><span><b>GitHub</b><small>github.com/amara-kone</small></span></div>
                    <div><i className="lp-pf"><DbIcon name="globe" /></i><span><b>Portfolio</b><small>amara-kone.dev</small></span></div>
                  </div>
                </div>
              </div>
            </div>

            <svg className="lp-link-svg" viewBox="0 0 120 140" fill="none">
              <path d="M0 20C34 20 20 100 58 100" />
              <circle cx="58" cy="100" r="4" />
            </svg>

            <div className="lp-qr-card">
              <div className="lp-qr-frame"><QrPattern size={29} /><span className="lp-scanline" /></div>
              <div className="lp-qr-cap"><i /><span>Scannez pour ouvrir<small>le profil dans le navigateur</small></span></div>
            </div>

            <div className="lp-notif">
              <span className="lp-notif-ic"><Bell /></span>
              <span><b>Nouvelle visite</b><small>Un recruteur a consulté votre profil</small></span>
            </div>
            <span className="lp-demo-tag">Données fictives de démonstration</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function UseCases() {
  return (
    <div className="lp-uses">
      <div className="lp-wrap lp-uses-in">
        <p className="lp-uses-label">Pensé pour les moments où l'on se présente.</p>
        <ul className="lp-uses-list">
          <li><Users />Salons</li>
          <li><Qr />Hackathons</li>
          <li><Doc />Entretiens</li>
          <li><Share />Networking</li>
        </ul>
      </div>
    </div>
  );
}

function Problem() {
  return (
    <section className="lp-block" id="probleme">
      <div className="lp-wrap">
        <div className="lp-head lp-rv">
          <span className="lp-eyebrow">Pourquoi ProfilHub</span>
          <h2 className="lp-h2">Le CV papier a fait son temps.</h2>
          <p className="lp-lede">
            Dans un salon ou un hackathon, vous croisez beaucoup de monde en peu de temps. Votre CV doit suivre le rythme.
          </p>
        </div>
        <div className="lp-compare">
          <div className="lp-col is-old lp-rv">
            <h3>CV papier <span className="lp-tag">Avant</span></h3>
            <ul>
              <li><Cross />Il faut en imprimer assez, et il s'abîme ou se perd.</li>
              <li><Cross />Une fois donné, il ne se met plus à jour.</li>
              <li><Cross />Vous ne savez pas qui l'a lu, ni s'il a été lu.</li>
              <li><Cross />Le recruteur doit retaper vos coordonnées.</li>
            </ul>
          </div>
          <div className="lp-col is-new lp-rv" style={delay(100)}>
            <h3>ProfilHub <span className="lp-tag">Maintenant</span></h3>
            <ul>
              <li><Check /><span><b>Un seul QR code</b> à montrer ou à imprimer sur un badge.</span></li>
              <li><Check /><span><b>Une page toujours à jour</b> : modifiez, tout le monde voit la dernière version.</span></li>
              <li><Check /><span><b>Des statistiques</b> et une alerte email à chaque visite.</span></li>
              <li><Check /><span><b>Le recruteur vous laisse ses coordonnées</b> directement.</span></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Steps() {
  return (
    <section className="lp-block lp-alt" id="comment">
      <div className="lp-wrap">
        <div className="lp-head lp-rv">
          <span className="lp-eyebrow">Comment ça marche</span>
          <h2 className="lp-h2">Du compte au premier contact, en trois étapes.</h2>
        </div>
        <div className="lp-steps">
          <article className="lp-step lp-rv">
            <div className="lp-step-n">01</div>
            <div>
              <h3>Créez votre profil</h3>
              <p>Inscrivez-vous, renseignez vos infos et importez votre CV en PDF. Votre QR code est généré tout de suite.</p>
            </div>
            <div className="lp-step-vis" aria-hidden="true">
              <div className="lp-mini-field"><small>Nom</small>Amara Koné</div>
              <div className="lp-mini-field"><small>Titre</small>Analyste de données</div>
              <div className="lp-mini-btn">Enregistrer</div>
            </div>
          </article>
          <article className="lp-step lp-rv" style={delay(100)}>
            <div className="lp-step-n">02</div>
            <div>
              <h3>Partagez en un scan</h3>
              <p>Montrez le QR code sur votre téléphone, imprimez-le sur votre badge, ou envoyez le lien sur WhatsApp ou LinkedIn.</p>
            </div>
            <div className="lp-step-vis" aria-hidden="true">
              <div className="lp-sv-share">
                <div className="lp-qr"><QrPattern size={21} /></div>
                <div className="lp-arrow-line" />
                <div className="lp-mini-phone"><i /></div>
              </div>
            </div>
          </article>
          <article className="lp-step lp-rv" style={delay(200)}>
            <div className="lp-step-n">03</div>
            <div>
              <h3>Soyez recontacté</h3>
              <p>Le recruteur consulte votre page, télécharge votre CV et peut vous laisser ses coordonnées. Vous êtes prévenu par email.</p>
            </div>
            <div className="lp-step-vis" aria-hidden="true">
              <div className="lp-visits">
                <div className="lp-visit"><span className="lp-visit-dot">RH</span><span>Recruteur<small>a consulté votre profil</small></span></div>
                <div className="lp-visit"><span className="lp-visit-dot">SM</span><span>Sophie M.<small>vous a laissé ses coordonnées</small></span></div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function CopyLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_LINK);
    } catch {
      // Clipboard can be unavailable (insecure context); the feedback is illustrative.
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button type="button" className={`lp-copy${copied ? ' is-ok' : ''}`} onClick={copy}>
      {copied ? 'Lien copié' : 'Copier le lien'}
    </button>
  );
}

function Features() {
  return (
    <section className="lp-block" id="fonctionnalites">
      <div className="lp-wrap">
        <div className="lp-head lp-rv">
          <span className="lp-eyebrow">Fonctionnalités</span>
          <h2 className="lp-h2">Tout ce qu'il faut pour être repéré.</h2>
          <p className="lp-lede">
            Six outils, un seul objectif : que les bonnes personnes vous trouvent, et que vous sachiez quand elles l'ont fait.
          </p>
        </div>

        <div className="lp-bento">
          <article className="lp-card is-dark lp-c5 lp-rv">
            <div>
              <span className="lp-k"><Qr />QR code instantané</span>
              <h3>Généré dès votre inscription.</h3>
              <p>Téléchargez-le en PNG ou SVG pour votre badge, votre carte ou vos supports imprimés.</p>
            </div>
            <div className="lp-prev lp-pv-qr" aria-hidden="true">
              <div className="lp-qr-big"><QrPattern size={25} /><span className="lp-scanline" /></div>
              <div className="lp-dl">
                <span className="lp-chipbtn"><Download />PNG</span>
                <span className="lp-chipbtn"><Download />SVG</span>
              </div>
            </div>
          </article>

          <article className="lp-card is-tint lp-c7 lp-rv" style={delay(80)}>
            <div>
              <span className="lp-k"><Doc />CV téléchargeable</span>
              <h3>Votre CV en PDF, un clic pour le récupérer.</h3>
              <p>Importez votre CV : les recruteurs le consultent depuis votre profil et le téléchargent.</p>
            </div>
            <div className="lp-prev lp-pv-cv" aria-hidden="true">
              <div className="lp-doc">
                <div className="lp-doc-hd">
                  <i />
                  <div style={{ flex: 1 }}>
                    <div className="lp-sk is-m" style={{ margin: '0 0 5px' }} />
                    <div className="lp-sk is-s" style={{ margin: 0 }} />
                  </div>
                </div>
                <div className="lp-sk" /><div className="lp-sk is-m" /><div className="lp-sk" />
                <div className="lp-sk is-b" /><div className="lp-sk is-m" /><div className="lp-sk is-s" />
              </div>
              <div className="lp-file">
                <span className="lp-pdf">PDF</span>
                <span><b>CV_Amara_Kone.pdf</b><small>Document de démonstration</small></span>
                <span className="lp-get"><Download /></span>
              </div>
            </div>
          </article>

          <article className="lp-card lp-c7 lp-rv">
            <div>
              <span className="lp-k"><Chart />Statistiques</span>
              <h3>Sachez combien de personnes consultent votre profil.</h3>
              <p>Suivez les consultations et la façon dont on vous a trouvé.</p>
            </div>
            <div className="lp-prev lp-pv-stats" aria-hidden="true">
              <div className="lp-stats-top">
                <div><small>Consultations · 7 jours</small><b>38</b></div>
                <span className="lp-up">Démo</span>
              </div>
              <div className="lp-bars">
                {[30, 45, 35, 70, 55, 85, 100].map((h, i) => <span key={i} style={bar(h, i)} />)}
              </div>
              <div className="lp-days">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}</div>
            </div>
          </article>

          <article className="lp-card lp-c5 lp-rv" style={delay(80)}>
            <div>
              <span className="lp-k"><Users />Visiteurs identifiés</span>
              <h3>Les recruteurs vous laissent leurs coordonnées.</h3>
              <p>Plus besoin de courir après une carte de visite.</p>
            </div>
            <div className="lp-prev lp-pv-vis" aria-hidden="true">
              <div className="lp-visit"><span className="lp-visit-dot">SM</span><span>Sophie M.<small>Téléphone et email</small></span><time>Aujourd'hui</time></div>
              <div className="lp-visit"><span className="lp-visit-dot">KD</span><span>Karim D.<small>Téléphone et message</small></span><time>Hier</time></div>
            </div>
          </article>

          <article className="lp-card is-tint lp-c6 lp-rv">
            <div>
              <span className="lp-k"><Bell />Alertes de visite</span>
              <h3>Un email à chaque nouvelle visite.</h3>
              <p>Soyez prévenu dès que quelqu'un consulte votre profil, pour relancer au bon moment.</p>
            </div>
            <div className="lp-prev lp-mail" aria-hidden="true">
              <div className="lp-mail-h"><LogoMark /><span><b>ProfilHub</b><small>Nouvelle visite sur votre profil</small></span></div>
              <div className="lp-mail-b">
                Bonne nouvelle : <strong>quelqu'un vient de consulter votre profil.</strong><br />
                Retrouvez le détail dans votre tableau de bord.<br />
                <span className="lp-mail-go">Voir mes statistiques</span>
              </div>
            </div>
          </article>

          <article className="lp-card lp-c6 lp-rv" style={delay(80)}>
            <div>
              <span className="lp-k"><Share />Partage en un clic</span>
              <h3>WhatsApp, LinkedIn ou simple lien.</h3>
              <p>Envoyez votre profil là où se trouvent vos contacts, sans friction.</p>
            </div>
            <div className="lp-prev">
              <div className="lp-share-link"><span>{DEMO_LINK}</span><CopyLink /></div>
              <div className="lp-share-row" aria-hidden="true">
                <span className="lp-sbtn"><WhatsAppIcon className="is-wa" />WhatsApp</span>
                <span className="lp-sbtn"><LinkedInIcon className="is-li" />LinkedIn</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section className="lp-block lp-alt" id="faq">
      <div className="lp-wrap lp-faq-grid">
        <div className="lp-head lp-rv">
          <span className="lp-eyebrow">FAQ</span>
          <h2 className="lp-h2">Questions fréquentes.</h2>
          <p className="lp-lede">Une question qui n'est pas là ? Créez votre profil, c'est le meilleur moyen de découvrir ProfilHub.</p>
        </div>
        <Faq />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-in">
        <div className="lp-foot-brand">
          <Link className="lp-logo" to="/"><LogoMark />ProfilHub</Link>
          <p>Votre identité professionnelle, à un scan. Un profil, un QR code, et des recruteurs qui peuvent vous retrouver.</p>
        </div>
        <div>
          <h4>Produit</h4>
          <ul>
            <li><a href="#fonctionnalites">Fonctionnalités</a></li>
            <li><a href="#comment">Comment ça marche</a></li>
            <li><a href="#faq">FAQ</a></li>
          </ul>
        </div>
        <div>
          <h4>Compte</h4>
          <ul>
            <li><Link to="/auth/login">Connexion</Link></li>
            <li><Link to="/auth/inscription">S'inscrire</Link></li>
            <li><Link to="/auth/password-reset">Mot de passe oublié</Link></li>
          </ul>
        </div>
        <div>
          <h4>Développeurs</h4>
          <ul>
            <li><a href="/api/docs/">Documentation de l'API</a></li>
          </ul>
        </div>
      </div>
      <div className="lp-wrap">
        <div className="lp-foot-base">
          <span>© {new Date().getFullYear()} ProfilHub. Tous droits réservés.</span>
          <span>Fait à Abidjan</span>
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);

  return (
    <div className="lp" ref={root}>
      <LandingNav />
      <main>
        <Hero />
        <UseCases />
        <Problem />
        <Steps />
        <Features />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
