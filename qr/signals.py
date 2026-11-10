from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import QRCode
from .utils import build_profile_qr_url


@receiver(post_save, sender=User)
def creer_qrcode(sender, instance, created, raw=False, **kwargs):
    """Crée le QR code d'un nouvel utilisateur. L'image est générée à la volée."""
    if created and not raw:
        QRCode.objects.get_or_create(
            user=instance,
            defaults={'url_cible': build_profile_qr_url(instance.username)},
        )
