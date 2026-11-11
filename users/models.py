from django.db import models
from django.contrib.auth.models import User
import uuid
from django.utils import timezone
from datetime import timedelta


# Lookup for users whose email address is confirmed, e.g. User.objects.filter(**VERIFIED).
VERIFIED = {'email_token__verified': True}


def is_email_verified(user):
    """Unverified accounts keep a private profile: no public page, QR code or API."""
    return bool(getattr(user, 'pk', None)) and EmailVerificationToken.objects.filter(user=user, verified=True).exists()


class EmailVerificationToken(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='email_token')
    token = models.UUIDField(default=uuid.uuid4, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    verified = models.BooleanField(default=False)

    class Meta:
        verbose_name = 'Token de vérification'

    def is_expired(self):
        return timezone.now() > self.created_at + timedelta(hours=1)

    def __str__(self):
        return f'Token de {self.user.username}'


class ThrottleEvent(models.Model):
    """One rate-limited action (login failure, email sent, ...).

    Stored in the database so limits hold across all application workers.
    `key` is a SHA-256 digest, so no email address or IP is stored in clear.
    """
    key = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Événement de limitation'
        indexes = [
            models.Index(fields=['key', 'created_at']),
            models.Index(fields=['created_at']),
        ]
