import { Link } from 'react-router';

import { Icon, type IconName } from '../../components/Icon';

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'qr', title: 'QR code instantané', text: 'Généré dès votre inscription. Téléchargez-le en PNG ou SVG pour votre badge.' },
  { icon: 'file', title: 'CV téléchargeable', text: 'Importez votre CV en PDF : les recruteurs le consultent et le téléchargent.' },
  { icon: 'chart', title: 'Statistiques', text: 'Suivez combien de personnes consultent votre profil, et comment.' },
  { icon: 'users', title: 'Visiteurs identifiés', text: 'Les recruteurs peuvent vous laisser leurs coordonnées directement.' },
  { icon: 'bell', title: 'Alertes de visite', text: 'Soyez prévenu par email à chaque nouvelle visite de votre profil.' },
  { icon: 'share', title: 'Partage en un clic', text: 'Partagez votre profil sur WhatsApp ou LinkedIn, ou copiez le lien.' },
];

const FAQ = [
  { q: "C'est quoi ProfilHub ?", a: 'Une page web professionnelle avec votre CV et un QR code unique. Un scan suffit pour que les recruteurs accèdent à votre parcours.' },
  { q: 'Est-ce gratuit ?', a: 'Oui. Le profil, le QR code, la page publique et le CV en ligne sont gratuits.' },
  { q: 'Comment fonctionne le QR code ?', a: 'Il pointe vers votre page publique. Imprimez-le sur un badge, une carte de visite ou votre CV papier : il reste valide même si vous modifiez votre profil.' },
  { q: 'Quels formats de CV sont acceptés ?', a: 'Le PDF uniquement, jusqu’à 5 Mo : c’est le format le plus fiable pour la consultation et le téléchargement.' },
  { q: 'Qui peut voir mon profil ?', a: 'Toute personne disposant de votre lien ou de votre QR code. N’y publiez que ce que vous souhaitez partager.' },
  { q: 'Mes données sont-elles protégées ?', a: 'Elles ne sont jamais vendues ni partagées. Vous pouvez supprimer votre compte et toutes vos données à tout moment.' },
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="brand">Profil<span>Hub</span></Link>
        <nav>
          <Link to="/auth/login" className="btn btn-ghost btn-sm">Connexion</Link>
          <Link to="/auth/inscription" className="btn btn-primary btn-sm">S'inscrire</Link>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="pill pill-brand"><Icon name="sparkles" size={14} /> Gratuit, en deux minutes</span>
            <h1>Votre CV en un <span>scan de QR code</span></h1>
            <p>
              Remplacez votre CV papier par une page professionnelle. Partagez-la en un instant
              lors de salons, hackathons et entretiens.
            </p>
            <div className="hero-actions">
              <Link to="/auth/inscription" className="btn btn-primary btn-lg">Créer mon profil</Link>
              <Link to="/auth/login" className="btn btn-ghost btn-lg">J'ai déjà un compte</Link>
            </div>
          </div>
          <div className="hero-visual">
            <img src="/static/image.png" alt="Exemple de profil ProfilHub avec QR code" width={480} height={360} />
          </div>
        </section>

        <section className="section" aria-labelledby="features-title">
          <h2 id="features-title">Tout ce qu'il faut pour être repéré</h2>
          <div className="features">
            {FEATURES.map((f) => (
              <article key={f.title} className="feature">
                <span className="stat-icon"><Icon name={f.icon} /></span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section section-narrow" aria-labelledby="faq-title">
          <h2 id="faq-title">Questions fréquentes</h2>
          <div className="faq">
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="cta">
          <h2>Prêt à vous démarquer ?</h2>
          <Link to="/auth/inscription" className="btn btn-primary btn-lg">Créer mon profil gratuit</Link>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} ProfilHub</span>
        <a href="/api/docs/" className="link">API</a>
      </footer>
    </div>
  );
}
