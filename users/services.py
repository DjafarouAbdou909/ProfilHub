"""Account business logic shared by the Django views and the API."""
import logging
import uuid
from datetime import timedelta

import cloudinary.uploader
from django.contrib.auth import logout
from django.utils import timezone

from . import throttle
from .email_utils import envoyer_email_verification
from .models import EmailVerificationToken

logger = logging.getLogger(__name__)

HOUR = timedelta(hours=1)
RESEND_COOLDOWN = timedelta(minutes=1)
RESEND_HOURLY_LIMIT = 5
DELETE_ATTEMPT_LIMIT = 5
DELETE_ATTEMPT_WINDOW = timedelta(minutes=15)


class AccountError(Exception):
    """An account action was refused; the message is safe to show."""


def resend_verification(request):
    """Send a new verification email. Return a success message or raise AccountError."""
    user = request.user
    token_obj, created = EmailVerificationToken.objects.get_or_create(user=user)
    if token_obj.verified:
        raise AccountError('Votre compte est déjà vérifié.')
    if not created and timezone.now() - token_obj.created_at < RESEND_COOLDOWN:
        raise AccountError('Veuillez patienter une minute avant de redemander un email.')
    if not throttle.consume(f'verify-resend:{user.pk}', RESEND_HOURLY_LIMIT, HOUR):
        raise AccountError("Trop de demandes d'email. Réessayez dans une heure.")

    if not created:
        token_obj.token = uuid.uuid4()
        token_obj.created_at = timezone.now()
        token_obj.save()

    if not envoyer_email_verification(request, user):
        raise AccountError("Erreur lors de l'envoi. Vérifiez votre adresse email.")
    return 'Un nouvel email de vérification a été envoyé !'


def _delete_cloudinary_files(username):
    """Best-effort removal of the user's uploaded photo and CV."""
    for public_id, resource_type in (
        (f'profiles/{username}/avatar', 'image'),
        (f'profiles/{username}/cv.pdf', 'raw'),
    ):
        try:
            cloudinary.uploader.destroy(public_id, resource_type=resource_type, invalidate=True)
        except Exception:
            logger.exception('Failed to delete Cloudinary asset %s', public_id)


def delete_account(request, password):
    """Delete the logged-in user's account after checking the password."""
    user = request.user
    if user.is_superuser:
        raise AccountError('Un compte administrateur ne peut pas être supprimé ici.')
    key = f'delete-account:{user.pk}'
    if throttle.is_limited(key, DELETE_ATTEMPT_LIMIT, DELETE_ATTEMPT_WINDOW):
        raise AccountError('Trop de tentatives. Réessayez dans 15 minutes.')
    if not user.check_password(password or ''):
        throttle.record(key)
        raise AccountError('Mot de passe incorrect.')

    username = user.username
    logout(request)
    user.delete()
    _delete_cloudinary_files(username)
