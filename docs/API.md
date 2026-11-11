# ProfilHub API (v1)

The ProfilHub API lets partner platforms display a user's public ProfilHub
profile and QR code. It only exposes information already visible on the
user's public page (`/u/<username>/`).

- Base URL: `https://profilhub.onrender.com/api/v1/`
- Interactive documentation: `https://profilhub.onrender.com/api/docs/`
- OpenAPI schema: `https://profilhub.onrender.com/api/schema/`

## Getting a key

Contact ProfilHub to get an API key. A ProfilHub administrator creates it in
the Django admin (*Clés API partenaires*) or with:

```bash
python manage.py create_api_key "CamerInd" --email tech@camerind.example --rate 1000
```

The key is shown once. Only a hash is stored, so a lost key must be replaced.
Keys can be revoked at any time by unchecking *Active*.

**Keep the key server-side.** Never put it in browser JavaScript or HTML.

## Endpoints

### `GET /profiles/{username}/` (API key required)

```bash
curl -H "Authorization: Api-Key phk_xxxxxxxx_..." \
  https://profilhub.onrender.com/api/v1/profiles/alice/
```

```json
{
  "username": "alice",
  "display_name": "Alice Kouassi",
  "initials": "AK",
  "title": "Développeuse Full Stack",
  "location": "Abidjan, Côte d'Ivoire",
  "bio": "...",
  "photo_url": "https://res.cloudinary.com/...",
  "cv_url": "https://profilhub.onrender.com/u/alice/cv/",
  "contact_email": "",
  "contact_phone": "",
  "links": {"linkedin": "...", "github": "", "portfolio": ""},
  "profile_url": "https://profilhub.onrender.com/u/alice/",
  "vcard_url": "https://profilhub.onrender.com/u/alice/vcard/",
  "qr_code": {
    "target_url": "https://profilhub.onrender.com/u/alice/?src=qr",
    "png_url": "https://profilhub.onrender.com/api/v1/profiles/alice/qr.png",
    "svg_url": "https://profilhub.onrender.com/api/v1/profiles/alice/qr.svg"
  },
  "updated_at": "2026-11-10T12:44:33Z"
}
```

`photo_url` and `cv_url` are `null` when not set.

### `GET /profiles/{username}/qr.png?size=300` and `GET /profiles/{username}/qr.svg` (no key)

QR code images pointing to the user's public page. They need no key so they
can be embedded directly:

```html
<img src="https://profilhub.onrender.com/api/v1/profiles/alice/qr.svg"
     alt="QR code ProfilHub" width="160" height="160">
```

`size` is the PNG side in pixels (64–1024). Images are cacheable for 24 hours.

## Errors and limits

| Status | Meaning |
|---|---|
| 401 | Missing, invalid or revoked API key |
| 404 | Unknown or deactivated user, or email address not yet confirmed |
| 429 | Rate limit exceeded (per key per hour; QR images: 300 per IP per hour) |

Errors are JSON: `{"detail": "..."}`.

## Integration notes

- Ask your users for their ProfilHub username (or profile link) and store it.
- Cache profile responses on your side (for example, for an hour) instead of
  calling the API on every page view.
- The API is versioned: breaking changes will ship under `/api/v2/`.
