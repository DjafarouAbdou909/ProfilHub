"""Account business logic shared by the Django views and the API."""
import logging
import shutil
import uuid
from datetime import timedelta
from urllib.parse import urlsplit

import cloudinary.uploader
from django.conf import settings
from django.contrib.auth import login, logout, update_session_auth_hash
from django.contrib.auth.forms import PasswordChangeForm
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.utils import timezone
from django.utils.http import urlsafe_base64_decode

from analytics.utils import get_client_ip
from cvqr.emails import first_name, send_email

from . import throttle
from .backends import is_login_locked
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


def _delete_uploaded_files(username):
    """Best-effort removal of the user's uploaded photo and CV."""
    if settings.LOCAL_MEDIA:
        root = (settings.MEDIA_ROOT / 'profiles').resolve()
        folder = (root / username).resolve()
        if folder.parent == root:  # a username such as '..' must not reach other folders
            shutil.rmtree(folder, ignore_errors=True)
        return
    for public_id, resource_type in (
        (f'profiles/{username}/avatar', 'image'),
        (f'profiles/{username}/cv.pdf', 'raw'),
    ):
        try:
            cloudinary.uploader.destroy(public_id, resource_type=resource_type, invalidate=True)
        except Exception:
            logger.exception('Failed to delete Cloudinary asset %s', public_id)


def change_password(request, data):
    """Change the logged-in user's password. Return None, or form errors as JSON data.

    Wrong current passwords are throttled like account deletion, the session
    stays valid, and the owner is told by email.
    """
    user = request.user
    key = f'change-password:{user.pk}'
    if throttle.is_limited(key, DELETE_ATTEMPT_LIMIT, DELETE_ATTEMPT_WINDOW):
        raise AccountError('Trop de tentatives. Réessayez dans 15 minutes.')
    form = PasswordChangeForm(user, {
        key_: str(data.get(key_) or '') for key_ in ('old_password', 'new_password1', 'new_password2')
    })
    if not form.is_valid():
        if 'old_password' in form.errors:
            throttle.record(key)
        return form.errors.get_json_data()
    form.save()
    update_session_auth_hash(request, user)
    if user.email:
        try:
            send_email('password_changed', user.email, 'Votre mot de passe a été modifié', {
                'name': first_name(user), 'link': f'{settings.SITE_URL}/auth/password-reset/',
            })
        except Exception:
            logger.exception('Failed to send password change email to user %s', user.pk)
    return None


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
    _delete_uploaded_files(username)


SIGNUP_LIMIT = 5
SIGNUP_ATTEMPT_LIMIT = 20
RESET_EMAIL_LIMIT = 3
RESET_IP_LIMIT = 10


def check_signup_allowed(request):
    """Count a sign-up attempt and raise AccountError when throttled.

    Every attempt counts, so the "email already used" error cannot be used
    to probe many addresses for existing accounts.
    """
    ip = get_client_ip(request)
    attempts_allowed = throttle.consume(f'signup-attempt-ip:{ip}', SIGNUP_ATTEMPT_LIMIT, HOUR)
    if not attempts_allowed or throttle.is_limited(f'signup-ip:{ip}', SIGNUP_LIMIT, HOUR):
        raise AccountError('Trop de tentatives depuis cette connexion. Réessayez plus tard.')


def register(request, form):
    """Create the account from a valid InscriptionForm, log in and send the verification email."""
    user = form.save()
    throttle.record(f'signup-ip:{get_client_ip(request)}')
    login(request, user, backend='users.backends.ThrottledModelBackend')
    envoyer_email_verification(request, user)
    return user


def log_in(request, form):
    """Validate an AuthenticationForm and log the user in, or raise AccountError."""
    if is_login_locked(request, form.data.get('username')):
        raise AccountError('Trop de tentatives de connexion. Réessayez dans 15 minutes.')
    if not form.is_valid():
        raise AccountError("Nom d'utilisateur ou mot de passe incorrect.")
    login(request, form.get_user())
    return form.get_user()


def request_password_reset(request, form):
    """Send a reset email for a valid PasswordResetForm, silently when throttled.

    The caller always answers the same way, so neither the throttle nor the
    existence of the address is revealed.
    """
    keys = [
        (f"reset-email:{form.cleaned_data['email'].strip().lower()}", RESET_EMAIL_LIMIT),
        (f'reset-ip:{get_client_ip(request)}', RESET_IP_LIMIT),
    ]
    if any(throttle.is_limited(key, limit, HOUR) for key, limit in keys):
        return
    for key, _ in keys:
        throttle.record(key)
    # Links point to the public address, not to whatever host served the request.
    site = urlsplit(settings.SITE_URL)
    form.save(
        request=request, domain_override=site.netloc, use_https=site.scheme == 'https',
        subject_template_name='emails/password_reset_subject.txt',
        email_template_name='emails/password_reset.txt',
        html_email_template_name='emails/password_reset.html',
    )


def user_from_reset_link(uidb64, token):
    """Return the user for a valid password reset link, or None."""
    try:
        user = User.objects.get(pk=urlsafe_base64_decode(uidb64).decode())
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None
    return user if default_token_generator.check_token(user, token) else None
