import logging
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail

from users import throttle
from users.models import EmailVerificationToken

from .models import Notification

logger = logging.getLogger(__name__)

OWNER_EMAIL_LIMIT = 10
OWNER_EMAIL_WINDOW = timedelta(hours=1)


def peut_recevoir_email(user):
    """Only email verified addresses, and cap emails per owner and hour.

    The cap does not depend on the sender, so rotating IPs cannot be used
    to flood an inbox.
    """
    if not user.email:
        return False
    try:
        if not user.email_token.verified:
            return False
    except EmailVerificationToken.DoesNotExist:
        return False
    return throttle.consume(f'owner-email:{user.pk}', OWNER_EMAIL_LIMIT, OWNER_EMAIL_WINDOW)


def creer_notification(user, type, message):
    """Crée une notification en base de données."""
    Notification.objects.create(
        user=user,
        type=type,
        message=message,
    )


def envoyer_notification_scan(user, source='direct', event=''):
    """Crée une notif dashboard + envoie un email pour chaque scan."""

    # Message selon la source
    if source == 'qr':
        msg = "Quelqu'un a scanné votre QR code et consulté votre profil."
    elif source == 'event' and event:
        msg = f"Quelqu'un a visité votre profil via l'événement « {event} »."
    else:
        msg = "Quelqu'un a visité votre profil via un lien direct."

    # 1. Notification dashboard
    creer_notification(user, Notification.TYPE_SCAN, msg)

    # 2. Email
    if not peut_recevoir_email(user):
        return
    try:
        send_mail(
            subject='ProfilHub — Nouvelle visite sur votre profil',
            message=(
                f'Bonjour {user.username},\n\n{msg}\n\n'
                f'Connectez-vous pour voir vos statistiques :\n{settings.SITE_URL}/dashboard/\n\n'
                "L'équipe ProfilHub"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )
    except Exception:
        logger.exception('Failed to send visit email to user %s', user.pk)


def marquer_tout_lu(user):
    """Marque toutes les notifications d'un utilisateur comme lues."""
    Notification.objects.filter(user=user, lu=False).update(lu=True)
