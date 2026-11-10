import logging

from django.core.mail import send_mail
from django.conf import settings
from django.urls import reverse

from .models import EmailVerificationToken

logger = logging.getLogger(__name__)


def envoyer_email_verification(request, user):
    """Génère ou récupère le token et envoie l'email de vérification."""
    token_obj, _ = EmailVerificationToken.objects.get_or_create(user=user)

    lien = request.build_absolute_uri(
        reverse('users:verifier_email', kwargs={'token': str(token_obj.token)})
    )

    sujet = 'Vérifiez votre compte ProfilHub'
    message = f"""Bonjour {user.username},

Merci de vous être inscrit sur ProfilHub !

Cliquez sur le lien ci-dessous pour vérifier votre compte.
Ce lien expire dans 1 heure.

{lien}

Si vous n'avez pas créé de compte, ignorez cet email.

L'équipe ProfilHub"""

    try:
        send_mail(
            sujet,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        logger.info('Verification email sent to user %s', user.pk)
        return True
    except Exception:
        logger.exception('Failed to send verification email to user %s', user.pk)
        return False
