import json
import logging
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_POST

from cvqr.emails import first_name, send_email
from notifications.models import Notification
from users.models import VERIFIED
from notifications.utils import creer_notification, peut_recevoir_email

from .forms import VisiteurForm
from .models import Visiteur
from .utils import get_client_ip

logger = logging.getLogger(__name__)

VISITOR_RATE_LIMIT = 5
VISITOR_RATE_WINDOW = timedelta(hours=1)


def _is_rate_limited(user, ip):
    """Limit submissions per IP and profile. Stored in the database so the
    limit holds across all application workers."""
    since = timezone.now() - VISITOR_RATE_WINDOW
    recent = Visiteur.objects.filter(user=user, ip_address=ip, created_at__gte=since)
    return recent.count() >= VISITOR_RATE_LIMIT


def _error(message, status):
    return JsonResponse({'status': 'error', 'message': message}, status=status)


@require_POST
def enregistrer_visiteur(request, username):
    user = User.objects.filter(username=username, is_active=True, **VERIFIED).first()
    if user is None:
        return _error('Profil introuvable.', 404)

    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        data = None
    if not isinstance(data, dict):
        return _error('Requête invalide.', 400)

    form = VisiteurForm({
        key: str(data.get(key) or '').strip()
        for key in ('nom', 'telephone', 'email', 'message')
    })
    if not form.is_valid():
        return JsonResponse({'status': 'error', 'errors': form.errors}, status=400)

    ip = get_client_ip(request)
    if _is_rate_limited(user, ip):
        return _error('Trop de tentatives. Réessayez plus tard.', 429)

    visiteur = form.save(commit=False)
    visiteur.user = user
    visiteur.ip_address = ip
    visiteur.email = visiteur.email or None
    visiteur.save()
    _notifier_proprietaire(user, visiteur)
    return JsonResponse({'status': 'ok'})


def _notifier_proprietaire(user, visiteur):
    msg = f'{visiteur.nom} ({visiteur.telephone}) a consulté votre profil.'
    if visiteur.email:
        msg += f' Email : {visiteur.email}'
    creer_notification(user, Notification.TYPE_SCAN, msg)

    if not peut_recevoir_email(user):
        return
    lien = f'{settings.SITE_URL}/app/visiteurs'
    try:
        send_email('visitor', user.email, f'{visiteur.nom} a laissé ses coordonnées', {
            'name': first_name(user), 'visitor': visiteur, 'link': lien,
        })
    except Exception:
        logger.exception('Failed to send visitor email to %s', user.username)
