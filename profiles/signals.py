from django.db.models.signals import post_save
from django.contrib.auth.models import User
from django.dispatch import receiver
from .models import Profile


@receiver(post_save, sender=User)
def creer_profil(sender, instance, created, **kwargs):
    """Crée automatiquement un profil vide à l'inscription."""
    if created:
        Profile.objects.create(
            user=instance,
            email_contact=instance.email,
        )


@receiver(post_save, sender=User)
def sauvegarder_profil(sender, instance, **kwargs):
    """Sauvegarde le profil si l'utilisateur est mis à jour."""
    if hasattr(instance, 'profile'):
        instance.profile.save()
