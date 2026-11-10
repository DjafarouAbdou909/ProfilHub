import json
import logging
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.db.models import Count, Q
from django.http import JsonResponse
from django.shortcuts import render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.http import require_POST

from notifications.models import Notification
from notifications.utils import creer_notification, peut_recevoir_email

from .forms import VisiteurForm
from .models import Visiteur
from .utils import get_client_ip, get_stats

logger = logging.getLogger(__name__)

VISITOR_RATE_LIMIT = 5
VISITOR_RATE_WINDOW = timedelta(hours=1)


@login_required
def mes_stats(request):
    stats = get_stats(request.user)
    return render(request, 'analytics/mes_stats.html', {'stats': stats})


@login_required
def mes_visiteurs(request):
    visiteurs = Visiteur.objects.filter(user=request.user)
    counts = visiteurs.aggregate(
        total=Count('id'),
        avec_email=Count('id', filter=Q(email__isnull=False) & ~Q(email='')),
        semaine=Count('id', filter=Q(created_at__gte=timezone.now() - timedelta(days=7))),
    )
    return render(request, 'analytics/mes_visiteurs.html', {
        'visiteurs': visiteurs,
        'total': counts['total'],
        'avec_email': counts['avec_email'],
        'semaine': counts['semaine'],
    })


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
    user = User.objects.filter(username=username, is_active=True).first()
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
    lien = f"{settings.SITE_URL}{reverse('analytics:mes_visiteurs')}"
    try:
        send_mail(
            subject='ProfilHub - Nouveau visiteur identifié',
            message=(
                f'Bonjour {user.username},\n\n'
                f'{visiteur.nom} a consulté votre profil.\n\n'
                f'Téléphone : {visiteur.telephone}\n'
                f"Email : {visiteur.email or 'Non fourni'}\n\n"
                f'Voir vos visiteurs :\n{lien}\n\n'
                "L'équipe ProfilHub"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )
    except Exception:
        logger.exception('Failed to send visitor email to %s', user.username)
