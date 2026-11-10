from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Profile


@receiver(post_save, sender=User)
def creer_profil(sender, instance, created, raw=False, **kwargs):
    """Crée automatiquement un profil vide à l'inscription."""
    if created and not raw:
        # The public contact email stays empty until the user chooses one:
        # the account email is used for login and password resets.
        Profile.objects.get_or_create(user=instance)
