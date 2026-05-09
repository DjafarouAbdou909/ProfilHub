from django.db.models.signals import post_save
from django.contrib.auth.models import User
from django.dispatch import receiver
from django.urls import reverse
from .models import QRCode
from .utils import generer_qr_png


@receiver(post_save, sender=User)
def creer_ou_maj_qrcode(sender, instance, created, **kwargs):
    """Crée ou met à jour le QR code après création/modification d'un utilisateur."""
    # On construit l'URL absolue manuellement (pas de request disponible dans signal)
    url_profil = url_profil = f'https://https://profilhub.onrender.com/u/{instance.username}/'

    if created:
        qr_obj = QRCode.objects.create(user=instance, url_cible=url_profil)
        image_file = generer_qr_png(url_profil)
        qr_obj.image.save(f'qr_{instance.username}.png', image_file, save=True)
