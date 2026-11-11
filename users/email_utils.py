import logging
import uuid

from django.urls import reverse
from django.utils import timezone

from cvqr.emails import first_name, send_email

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

    try:
        send_email('verification', user.email, 'Confirmez votre adresse email', {
            'name': first_name(user), 'link': lien,
        })
        logger.info('Verification email sent to user %s', user.pk)
        return True
    except Exception:
        logger.exception('Failed to send verification email to user %s', user.pk)
        return False
