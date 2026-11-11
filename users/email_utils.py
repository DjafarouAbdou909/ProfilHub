import logging
import uuid

from django.core.mail import send_mail
from django.conf import settings
from django.urls import reverse
from django.utils import timezone

from .models import EmailVerificationToken

logger = logging.getLogger(__name__)


def envoyer_email_verification(request, user):
    """Send a verification email with a fresh link, valid for one hour."""
    token_obj, created = EmailVerificationToken.objects.get_or_create(user=user)
    if not created:
        # A resent email must not carry the original, possibly expired, link.
        token_obj.token = uuid.uuid4()
        token_obj.created_at = timezone.now()
        token_obj.save(update_fields=['token', 'created_at'])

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
