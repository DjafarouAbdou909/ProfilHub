# CVnumerique — Plateforme de CV numérique via QR Code

## Phase 1 : Auth + Profils + Page publique

### Structure du projet

```
cvqr/
├── manage.py
├── requirements.txt
├── setup.sh
├── cvqr/                    # Config Django
│   ├── settings.py
│   ├── urls.py
│   ├── wsgi.py
│   └── templates/
│       └── base.html
├── users/                   # App authentification
│   ├── forms.py
│   ├── views.py
│   ├── urls.py
│   └── templates/users/
│       ├── inscription.html
│       └── connexion.html
├── profiles/                # App profils
│   ├── models.py            # Modèle Profile
│   ├── forms.py             # Formulaire d'édition
│   ├── views.py             # Vues
│   ├── urls.py
│   ├── signals.py           # Auto-création profil
│   ├── admin.py
│   └── templates/profiles/
│       ├── accueil.html
│       ├── dashboard.html
│       ├── modifier_profil.html
│       └── page_publique.html
└── media/                   # Uploads (gitignore)
```

### Installation

```bash
# 1. Cloner ou décompresser le projet
cd cvqr

# 2. Créer et activer l'environnement virtuel
python -m venv venv
source venv/bin/activate        # Linux/Mac
# venv\Scripts\activate         # Windows

# 3. Lancer le script de démarrage
chmod +x setup.sh
./setup.sh

# 4. Démarrer le serveur
python manage.py runserver
```

### URLs disponibles

| URL | Description |
|-----|-------------|
| `/` | Page d'accueil publique |
| `/auth/inscription/` | Créer un compte |
| `/auth/login/` | Se connecter |
| `/auth/logout/` | Se déconnecter |
| `/dashboard/` | Dashboard utilisateur (privé) |
| `/dashboard/modifier/` | Éditer le profil (privé) |
| `/u/<username>/` | Page publique d'un profil |
| `/u/<username>/cv/` | Télécharger le CV PDF |
| `/admin/` | Interface d'administration |

### Variables d'environnement

Créez un fichier `.env` à la racine :

```env
SECRET_KEY=votre-clé-secrète-très-longue
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
```

### Phases suivantes

- **Phase 2** : Génération QR Code (PNG/SVG téléchargeable)
- **Phase 3** : Analytics (comptage scans, date, IP, paramètre événement), vCard
- **Phase 4** : Déploiement VPS, PostgreSQL, S3 pour les médias
