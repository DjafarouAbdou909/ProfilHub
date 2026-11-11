# Déployer ProfilHub sur OuiHeberg (cPanel)

Cible : hébergement web cPanel, sans nom de domaine payant.

| Élément | Choix |
|---|---|
| Adresse | Sous-domaine gratuit DuckDNS, par ex. `profilhub.duckdns.org` |
| HTTPS | AutoSSL (Let's Encrypt) de cPanel |
| Application | cPanel « Setup Python App » (Passenger), fichier `passenger_wsgi.py` |
| Base de données | PostgreSQL gratuite chez Neon |
| Fichiers (photos, CV) | Cloudinary |
| Emails | SMTP Gmail (mot de passe d'application) ou Brevo |

## 0. Prérequis à vérifier

Dans cPanel :

- **Setup Python App** est présent et propose **Python 3.12 ou plus** (Django 6 l'exige). Sinon, le déploiement est impossible sur cette offre.
- **Terminal** est disponible (ou SSH).
- **Domaines** permet d'ajouter un domaine.
- Notez l'**adresse IP partagée** du serveur (colonne de droite de l'accueil cPanel, « Shared IP Address »).

## 1. Adresse gratuite

1. Sur [duckdns.org](https://www.duckdns.org), connectez-vous et créez le sous-domaine `profilhub`.
2. Dans le champ **current ip**, saisissez l'adresse IP partagée de cPanel, puis **update ip**.
3. Vérifiez : `nslookup profilhub.duckdns.org` doit renvoyer cette IP (quelques minutes).

## 2. Domaine et HTTPS dans cPanel

1. **Domaines → Créer un domaine** : `profilhub.duckdns.org`, racine `/home/<utilisateur>/profilhub.duckdns.org`.
2. **SSL/TLS Status → Run AutoSSL**. Attendez que le domaine affiche un certificat valide.

## 3. Base de données

1. Créez un projet sur [neon.tech](https://neon.tech) et copiez la chaîne de connexion :
   `postgresql://<user>:<mot-de-passe>@<hôte>/<base>?sslmode=require`.
2. Pour reprendre les données existantes de Render (depuis votre machine) :

   ```bash
   pg_dump --no-owner --no-acl "<DATABASE_URL Render>" -Fc -f profilhub.dump
   pg_restore --no-owner --no-acl -d "<DATABASE_URL Neon>" profilhub.dump
   ```

## 4. Emails sans domaine

Gmail :

1. Activez la validation en deux étapes du compte Google.
2. Créez un **mot de passe d'application** (Compte Google → Sécurité).
3. Utilisez les variables `EMAIL_*` de l'étape 6 avec `EMAIL_HOST=smtp.gmail.com`.

Limites : environ 500 emails par jour, expéditeur = l'adresse Gmail. Resend n'est utilisable qu'avec un domaine vérifié.

## 5. Code

Dans **Terminal** :

```bash
cd ~
git clone https://github.com/DjafarouAbdou909/CV_QRCODE.git profilhub
```

Le dépôt étant privé, utilisez un *personal access token* GitHub comme mot de passe, ou une clé SSH de déploiement.

## 6. Application Python

**Setup Python App → Create Application** :

| Champ | Valeur |
|---|---|
| Python version | 3.12 (ou plus) |
| Application root | `profilhub` |
| Application URL | `profilhub.duckdns.org` |
| Application startup file | `passenger_wsgi.py` |
| Application Entry point | `application` |

Créez la configuration dans **Terminal**. Ce fichier est lu à la fois par l'application et par les commandes `manage.py` ; il se trouve hors du dossier public du domaine.

```bash
cd ~/profilhub
cat > .env <<'ENV'
DEBUG=False
SECRET_KEY=<longue chaîne aléatoire>
SITE_URL=https://profilhub.duckdns.org
ALLOWED_HOSTS=profilhub.duckdns.org
CSRF_TRUSTED_ORIGINS=https://profilhub.duckdns.org
DATABASE_URL=<chaîne Neon>
CLOUDINARY_CLOUD_NAME=<…>
CLOUDINARY_API_KEY=<…>
CLOUDINARY_API_SECRET=<…>
EMAIL_HOST=smtp.gmail.com
EMAIL_HOST_USER=<votre.adresse@gmail.com>
EMAIL_HOST_PASSWORD=<mot de passe d'application>
DEFAULT_FROM_EMAIL=ProfilHub <votre.adresse@gmail.com>
ENV
chmod 600 .env
```

Générez `SECRET_KEY` avec `python3 -c "import secrets; print(secrets.token_urlsafe(50))"`.
Ne définissez pas `CLIENT_IP_HEADER` : sans proxy devant le serveur, l'adresse de connexion est la seule fiable.

Copiez la commande **« Enter to the virtual environment »** affichée en haut de la page Setup Python App, puis :

```bash
source /home/<utilisateur>/virtualenv/profilhub/3.12/bin/activate && cd ~/profilhub
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py check --deploy
python manage.py createsuperuser   # si la base est neuve
mkdir -p tmp
```

Cliquez sur **Restart** dans Setup Python App, puis ouvrez `https://profilhub.duckdns.org`.

## 7. Conserver les QR codes déjà imprimés

Les QR codes générés jusqu'ici pointent vers `profilhub.onrender.com`. Gardez le service Render et ajoutez-y la variable :

```
REDIRECT_TO=https://profilhub.duckdns.org
```

Chaque visite de l'ancienne adresse est alors redirigée (301) vers la même page sur la nouvelle.

## Mises à jour

```bash
source /home/<utilisateur>/virtualenv/profilhub/3.12/bin/activate && cd ~/profilhub
git pull
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
touch tmp/restart.txt
```

## Dépannage

| Symptôme | Cause probable |
|---|---|
| Page « Bad Request (400) » | `ALLOWED_HOSTS` ne contient pas l'adresse |
| Erreur CSRF à la connexion | `CSRF_TRUSTED_ORIGINS` manquant ou sans `https://` |
| Erreur 500 au démarrage | Variable obligatoire absente : voir `stderr.log` dans `~/profilhub` |
| Pages sans style | `collectstatic` non exécuté |
| Envoi de photo ou CV refusé | Variables Cloudinary absentes |
| Emails non reçus | Variables `EMAIL_*` incorrectes ou mot de passe d'application révoqué |
