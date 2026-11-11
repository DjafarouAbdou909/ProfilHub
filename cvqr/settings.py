import sys
from pathlib import Path

import dj_database_url
from decouple import Csv, config
from django.core.exceptions import ImproperlyConfigured
from django.utils.csp import CSP

BASE_DIR = Path(__file__).resolve().parent.parent

DEBUG = config('DEBUG', default=False, cast=bool)


def required_in_production(name):
    """Read a setting that is mandatory in production and optional in DEBUG."""
    return config(name, default='') if DEBUG else config(name)


SECRET_KEY = config('SECRET_KEY', default='')
if not SECRET_KEY:
    if not DEBUG:
        raise ImproperlyConfigured('SECRET_KEY must be set when DEBUG is False.')
    SECRET_KEY = 'django-insecure-local-development-only'

ALLOWED_HOSTS = config(
    'ALLOWED_HOSTS',
    default='127.0.0.1,localhost,profilhub.onrender.com',
    cast=Csv(),
)
CSRF_TRUSTED_ORIGINS = config(
    'CSRF_TRUSTED_ORIGINS',
    default='https://profilhub.onrender.com',
    cast=Csv(),
)

# Public base URL, used where no request is available (signals, emails, QR codes).
SITE_URL = config('SITE_URL', default='https://profilhub.onrender.com').rstrip('/')

# Header carrying the real client IP, set by a trusted reverse proxy. Empty
# means the connection address. Render (which sets RENDER=true) runs behind
# Cloudflare, which always overwrites CF-Connecting-IP; elsewhere set it only
# when such a proxy is in front of the app.
CLIENT_IP_HEADER = config(
    'CLIENT_IP_HEADER',
    default='CF-Connecting-IP' if config('RENDER', default=False, cast=bool) else '',
)

# When set (e.g. on a retired deployment), every request is permanently
# redirected to this origin with the same path, so printed QR codes that
# encode the old address keep working.
REDIRECT_TO = config('REDIRECT_TO', default='').rstrip('/')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.sites',
    # Apps locales
    'users',
    'profiles',
    'qr',
    'adminpanel',
    'analytics',
    'notifications',
    'api',
    'rest_framework',
    'drf_spectacular',
    'drf_spectacular_sidecar',
    'cloudinary_storage',
    'cloudinary',
]

MIDDLEWARE = [
    'cvqr.middleware.RedirectToCanonicalOrigin',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'django.middleware.csp.ContentSecurityPolicyMiddleware',
]

ROOT_URLCONF = 'cvqr.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'cvqr' / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
                'django.template.context_processors.csp',
            ],
        },
    },
]

WSGI_APPLICATION = 'cvqr.wsgi.application'

DATABASES = {
    'default': dj_database_url.config(
        default=config('DATABASE_URL', default=f'sqlite:///{BASE_DIR / "db.sqlite3"}'),
        conn_max_age=600,
    )
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Content Security Policy. Inline scripts must carry the per-request nonce
# ({{ csp_nonce }}) and inline event handlers are not allowed. Inline style
# attributes are still permitted.
SECURE_CSP = {
    'default-src': [CSP.SELF],
    'script-src': [CSP.SELF, CSP.NONCE],
    'style-src': [CSP.SELF, CSP.UNSAFE_INLINE, 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
    'font-src': [CSP.SELF, 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
    # blob: lets the profile form preview a photo before it is uploaded.
    'img-src': [CSP.SELF, 'data:', 'blob:', 'https://res.cloudinary.com'],
    'frame-src': ['https://docs.google.com'],
    'connect-src': [CSP.SELF],
    'object-src': [CSP.NONE],
    'base-uri': [CSP.SELF],
    'form-action': [CSP.SELF],
    'frame-ancestors': [CSP.NONE],
}

REST_FRAMEWORK = {
    'DEFAULT_RENDERER_CLASSES': ['rest_framework.renderers.JSONRenderer'],
    'DEFAULT_PARSER_CLASSES': ['rest_framework.parsers.JSONParser'],
    'DEFAULT_AUTHENTICATION_CLASSES': [],
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated'],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'UNAUTHENTICATED_USER': None,
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'ProfilHub API',
    'DESCRIPTION': (
        'API publique de ProfilHub pour les partenaires. Elle donne accès au profil '
        'public et au QR code des utilisateurs. Demandez une clé API à ProfilHub.'
    ),
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'SERVE_PERMISSIONS': ['rest_framework.permissions.AllowAny'],
    'SERVE_AUTHENTICATION': [],
    'PREPROCESSING_HOOKS': ['api.schema.only_public_api'],
    'SWAGGER_UI_DIST': 'SIDECAR',
    'SWAGGER_UI_FAVICON_HREF': 'SIDECAR',
    'REDOC_DIST': 'SIDECAR',
}

LANGUAGE_CODE = 'fr-fr'
TIME_ZONE = 'Africa/Abidjan'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
# Production build of the React app (frontend/), served under /static/app/.
STATICFILES_DIRS = [BASE_DIR / 'frontend' / 'dist']

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# DEFAULT_FILE_STORAGE and STATICFILES_STORAGE were removed in Django 5.1.
STORAGES = {
    'default': {
        'BACKEND': 'cloudinary_storage.storage.MediaCloudinaryStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedStaticFilesStorage',
    },
}
# Serve app static files even if collectstatic was not run during the build.
WHITENOISE_USE_FINDERS = True

CLOUDINARY_STORAGE = {
    'CLOUD_NAME': required_in_production('CLOUDINARY_CLOUD_NAME'),
    'API_KEY': required_in_production('CLOUDINARY_API_KEY'),
    'API_SECRET': required_in_production('CLOUDINARY_API_SECRET'),
}

# Development only: store uploaded photos and CVs in MEDIA_ROOT instead of
# Cloudinary. On by default in DEBUG when Cloudinary is not configured.
LOCAL_MEDIA = config('LOCAL_MEDIA', default=DEBUG and not all(CLOUDINARY_STORAGE.values()), cast=bool)
if LOCAL_MEDIA and not DEBUG:
    raise ImproperlyConfigured('LOCAL_MEDIA requires DEBUG: local uploads are not served in production.')
if LOCAL_MEDIA:
    SECURE_CSP['frame-src'].append(CSP.SELF)  # CV preview of a local PDF

# Email: Resend when RESEND_API_KEY is set, otherwise SMTP when EMAIL_HOST is
# set (e.g. Gmail or Brevo, which work without owning a domain), otherwise the
# console in development. Production requires one of the two.
RESEND_API_KEY = config('RESEND_API_KEY', default='')
EMAIL_HOST = config('EMAIL_HOST', default='')
EMAIL_PORT = config('EMAIL_PORT', default=587, cast=int)
EMAIL_HOST_USER = config('EMAIL_HOST_USER', default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='')
EMAIL_USE_TLS = config('EMAIL_USE_TLS', default=True, cast=bool)
EMAIL_TIMEOUT = 15
if RESEND_API_KEY:
    EMAIL_BACKEND = 'cvqr.email_backend.ResendEmailBackend'
elif EMAIL_HOST:
    EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
elif DEBUG:
    EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
else:
    raise ImproperlyConfigured('Set RESEND_API_KEY or EMAIL_HOST to send emails.')
# SMTP providers such as Gmail only send from the authenticated address.
DEFAULT_FROM_EMAIL = config(
    'DEFAULT_FROM_EMAIL',
    default=f'ProfilHub <{EMAIL_HOST_USER}>' if EMAIL_HOST and not RESEND_API_KEY and EMAIL_HOST_USER
    else 'ProfilHub <onboarding@resend.dev>',
)

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

AUTHENTICATION_BACKENDS = ['users.backends.ThrottledModelBackend']

LOGIN_URL = '/auth/login/'
LOGIN_REDIRECT_URL = '/app/'
LOGOUT_REDIRECT_URL = '/'

SITE_ID = 1

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REFERRER_POLICY = 'same-origin'
    # Start with a short HSTS max-age and raise it once HTTPS is confirmed
    # stable (e.g. 31536000). Subdomains and preload are deliberately off.
    SECURE_HSTS_SECONDS = config('SECURE_HSTS_SECONDS', default=86400, cast=int)
    # W008: Render terminates TLS and redirects HTTP to HTTPS at its edge, so
    # an app-level redirect is redundant and could break internal health checks.
    # W005/W021: HSTS subdomains and preload are hard to undo; keep them off.
    SILENCED_SYSTEM_CHECKS = ['security.W008', 'security.W005', 'security.W021']

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'INFO'},
}

if 'test' in sys.argv:
    # Speed up the test suite; never used outside of tests.
    PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
