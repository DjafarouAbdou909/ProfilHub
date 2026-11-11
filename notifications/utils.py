import logging
from datetime import timedelta

from django.conf import settings

from cvqr.emails import first_name, send_email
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

    if source == 'qr':
        msg, source_label = "Quelqu'un a scanné votre QR code et consulté votre profil.", 'Scan du QR code'
    elif source == 'event' and event:
        msg, source_label = f"Quelqu'un a visité votre profil via l'événement « {event} ».", f'Événement « {event} »'
    else:
        msg, source_label = "Quelqu'un a visité votre profil via un lien direct.", 'Lien direct'

    # 1. Notification dashboard
    creer_notification(user, Notification.TYPE_SCAN, msg)

    # 2. Email
    if not peut_recevoir_email(user):
        return
    try:
        send_email('visit', user.email, 'Nouvelle visite sur votre profil', {
            'name': first_name(user), 'message': msg, 'source_label': source_label,
            'link': f'{settings.SITE_URL}/app/statistiques',
        })
    except Exception:
        logger.exception('Failed to send visit email to user %s', user.pk)


def marquer_tout_lu(user):
    """Marque toutes les notifications d'un utilisateur comme lues."""
    Notification.objects.filter(user=user, lu=False).update(lu=True)
