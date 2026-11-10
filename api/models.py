import hashlib
import hmac
import secrets

from django.db import models

KEY_PREFIX = 'phk'


def hash_key(key):
    return hashlib.sha256(key.encode()).hexdigest()


class PartnerApiKey(models.Model):
    """API key issued to a partner (e.g. a job board) for the public API.

    Only a SHA-256 digest of the key is stored; the clear key is shown once,
    when it is created.
    """
    name = models.CharField('Partenaire', max_length=100)
    contact_email = models.EmailField('Email de contact', blank=True)
    prefix = models.CharField(max_length=12, unique=True, editable=False)
    hashed_key = models.CharField(max_length=64, editable=False)
    is_active = models.BooleanField('Active', default=True)
    requests_per_hour = models.PositiveIntegerField('Requêtes par heure', default=1000)
    created_at = models.DateTimeField(auto_now_add=True)
    last_used_at = models.DateTimeField('Dernière utilisation', null=True, blank=True, editable=False)

    class Meta:
        verbose_name = 'Clé API partenaire'
        verbose_name_plural = 'Clés API partenaires'

    def __str__(self):
        return f'{self.name} ({self.prefix})'

    @classmethod
    def generate(cls, **fields):
        """Create a key and return (instance, clear_key)."""
        prefix = secrets.token_hex(4)
        clear_key = f'{KEY_PREFIX}_{prefix}_{secrets.token_urlsafe(32)}'
        instance = cls(prefix=prefix, hashed_key=hash_key(clear_key), **fields)
        return instance, clear_key

    @classmethod
    def from_clear_key(cls, clear_key):
        """Return the active key matching `clear_key`, or None."""
        parts = clear_key.split('_', 2)
        if len(parts) != 3 or parts[0] != KEY_PREFIX:
            return None
        key = cls.objects.filter(prefix=parts[1], is_active=True).first()
        if key and hmac.compare_digest(key.hashed_key, hash_key(clear_key)):
            return key
        return None
