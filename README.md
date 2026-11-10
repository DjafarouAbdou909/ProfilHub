# ProfilHub

Digital CV with a QR code: each user gets a public profile page
(`/u/<username>/`), a QR code pointing to it, visit statistics and a
contact form for visitors.

## Architecture

- **Django** (`cvqr/` settings, apps `users`, `profiles`, `qr`, `analytics`,
  `notifications`, `adminpanel`, `api`) serves the public pages, authentication
  pages and the APIs.
- **React app** (`frontend/`, Vite + TypeScript) is the logged-in area at `/app/`.
  It talks to the internal API `/api/app/` with the Django session and CSRF.
- **Partner API** `/api/v1/` (Django REST Framework), documented at `/api/docs/`.
  See [docs/API.md](docs/API.md).
- Uploads go to Cloudinary, emails through Resend, data in PostgreSQL.

## Local setup

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cat > .env <<'ENV'
DEBUG=True
RESEND_API_KEY=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
ENV
python manage.py migrate
python manage.py runserver
```

### Frontend

The production build is committed in `frontend/dist/` so deployment does not
need Node. **Rebuild and commit it after any change in `frontend/src/`:**

```bash
cd frontend
npm ci
npm run build      # type-checks, then builds into frontend/dist/app/
npm run dev        # dev server on :5173, proxying to Django on :8000
```

## Tests

```bash
python manage.py test
cd frontend && npm run typecheck
```

## Deployment (Render)

Required environment variables: `SECRET_KEY`, `DATABASE_URL`, `RESEND_API_KEY`,
`DEFAULT_FROM_EMAIL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`. Optional: `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`,
`SITE_URL`, `CLIENT_IP_HEADER` (default `CF-Connecting-IP`), `SECURE_HSTS_SECONDS`.

The build must run `python manage.py migrate` (and ideally `collectstatic`).

## Partner API keys

```bash
python manage.py create_api_key "Partner name" --email contact@partner.example
```

Or create one in the Django admin (*Clés API partenaires*). The key is shown once.
