from .models import Notification
from django.core.mail import send_mail
from django.conf import settings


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

    # 2. Email si l'utilisateur a un email
    if user.email and getattr(settings, 'EMAIL_HOST_USER', None):
        try:
            send_mail(
                subject='🔔 ProfilHub — Nouvelle visite sur votre profil',
                message=f"""Bonjour {user.username},

{msg}

Connectez-vous pour voir vos statistiques :
{settings.SITE_URL if hasattr(settings, 'SITE_URL') else 'https://cvqrcodec1.pythonanywhere.com'}/dashboard/

L'équipe ProfilHub
""",
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
        except Exception:
            pass


def marquer_tout_lu(user):
    """Marque toutes les notifications d'un utilisateur comme lues."""
    Notification.objects.filter(user=user, lu=False).update(lu=True)
