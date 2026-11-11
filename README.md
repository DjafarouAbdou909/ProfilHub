# ProfilHub

A digital CV platform. Each user gets a public profile page, a QR code that links to it, visit analytics and a visitor contact form.

## Architecture

| Component | Stack | Path |
|---|---|---|
| Web app: landing, authentication, user area, admin panel | React 19, TypeScript, Vite | `frontend/` |
| Public profile pages (`/u/<username>/`) | Django templates | `profiles/` |
| Backend | Django 6, PostgreSQL | `cvqr/`, `users/`, `profiles/`, `qr/`, `analytics/`, `notifications/` |
| Internal API (`/api/app/`) | Django REST Framework, session auth | `api/app_views.py`, `api/auth_views.py`, `api/admin_views.py` |
| Partner API (`/api/v1/`) | Django REST Framework, API keys | `api/views.py` |
| File storage / email | Cloudinary / Resend | |

## Requirements

- Python 3.12
- Node.js 22 (frontend development only)

## Setup

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

## Configuration

| Variable | Required | Default |
|---|---|---|
| `SECRET_KEY` | yes, unless `DEBUG` | |
| `DATABASE_URL` | no | `sqlite:///db.sqlite3` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | yes, unless `DEBUG` | |
| `LOCAL_MEDIA` | no, `DEBUG` only | `True` in `DEBUG` without Cloudinary keys; stores uploads in `media/` |
| `RESEND_API_KEY` or `EMAIL_HOST` | one of them, unless `DEBUG` | emails printed to the console |
| `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS` | with `EMAIL_HOST` | `587`, empty, empty, `True` |
| `DEFAULT_FROM_EMAIL` | no | `ProfilHub <EMAIL_HOST_USER>` with SMTP, otherwise `ProfilHub <onboarding@resend.dev>` |
| `DEBUG` | no | `False` |
| `SITE_URL` | no | `https://profilhub.onrender.com` |
| `ALLOWED_HOSTS` | no | `127.0.0.1,localhost,profilhub.onrender.com` |
| `CSRF_TRUSTED_ORIGINS` | no | `https://profilhub.onrender.com` |
| `CLIENT_IP_HEADER` | no | `CF-Connecting-IP` on Render, otherwise empty (connection address) |
| `REDIRECT_TO` | no | empty; set on a retired deployment to redirect to the new origin |
| `SECURE_HSTS_SECONDS` | no | `86400` |

## Frontend

```bash
cd frontend
npm ci
npm run dev     # http://localhost:5173
npm run build   # outputs to frontend/dist/
```

The dev server proxies API and auth requests to Django at `DJANGO_URL` (default `http://127.0.0.1:8000`):

```bash
DJANGO_URL=http://127.0.0.1:8082 npm run dev
```

`frontend/dist/` is committed and served by Django. Rebuild it with every change to `frontend/src/`.

## Testing

```bash
python manage.py test
npm --prefix frontend run typecheck
```

## Deployment

- cPanel / Passenger (OuiHeberg): [docs/DEPLOY_OUIHEBERG.md](docs/DEPLOY_OUIHEBERG.md). Entry point: `passenger_wsgi.py`.
- Render: build `pip install -r requirements.txt && python manage.py migrate && python manage.py collectstatic --noinput`, start `gunicorn cvqr.wsgi`.

## Partner API

Reference: [docs/API.md](docs/API.md). Interactive docs: `/api/docs/`.

```bash
python manage.py create_api_key "Partner" --email contact@partner.example
```
