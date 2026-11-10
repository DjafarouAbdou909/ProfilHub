import logging
import re

from django.contrib.auth.models import User
from django.http import Http404, HttpResponse
from django.shortcuts import get_object_or_404, redirect, render

from .models import Profile
from analytics.models import Scan
from analytics.utils import enregistrer_scan
from notifications.utils import envoyer_notification_scan

logger = logging.getLogger(__name__)

# Event labels end up in notification emails: allow a short slug only.
EVENT_RE = re.compile(r'[\w -]{1,40}')


def accueil(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')
    return render(request, 'profiles/accueil.html')


def page_publique(request, username):
    user = get_object_or_404(User, username=username, is_active=True)
    profile = get_object_or_404(Profile, user=user)

    if request.user != user:
        event = request.GET.get('event', '').strip()
        if not EVENT_RE.fullmatch(event):
            event = ''
        source = Scan.SOURCE_QR if request.GET.get('src') == 'qr' else Scan.SOURCE_DIRECT
        if event:
            source = Scan.SOURCE_EVENT
        # Notify only on a new unique visit, not on every page refresh.
        if enregistrer_scan(request, user, source=source, event=event):
            envoyer_notification_scan(user, source=source, event=event)

    return render(request, 'profiles/page_publique.html', {
        'profile': profile,
        'user_profil': user,
    })


def telecharger_cv(request, username):
    user = get_object_or_404(User, username=username, is_active=True)
    profile = get_object_or_404(Profile, user=user)
    cv_url = str(profile.cv or '')
    if not cv_url.startswith('https://'):
        raise Http404('Aucun CV disponible.')
    return redirect(cv_url)


def _vcard_escape(value):
    """Escape a text value per RFC 6350 section 3.4."""
    return (
        str(value)
        .replace('\\', '\\\\')
        .replace('\r\n', '\n')
        .replace('\r', '\n')
        .replace('\n', '\\n')
        .replace(',', '\\,')
        .replace(';', '\\;')
    )


def telecharger_vcard(request, username):
    user = get_object_or_404(User, username=username, is_active=True)
    profile = get_object_or_404(Profile, user=user)
    display_name = profile.get_display_name()
    nom_parts = display_name.split(' ', 1)
    prenom = nom_parts[0]
    nom = nom_parts[1] if len(nom_parts) > 1 else ''
    e = _vcard_escape
    lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        f'FN:{e(display_name)}',
        f'N:{e(nom)};{e(prenom)};;;',
    ]
    if profile.poste:
        lines.append(f'TITLE:{e(profile.poste)}')
    if profile.email_contact:
        lines.append(f'EMAIL;TYPE=INTERNET:{e(profile.email_contact)}')
    if profile.localisation:
        lines.append(f'ADR:;;{e(profile.localisation)};;;;')
    for url in (profile.linkedin, profile.github, profile.portfolio):
        if url:
            lines.append(f'URL:{url}')
    lines.append(f'URL:{request.build_absolute_uri(profile.get_absolute_url())}')
    lines.append('END:VCARD')
    vcf = '\r\n'.join(lines) + '\r\n'
    response = HttpResponse(vcf, content_type='text/vcard; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="{user.username}.vcf"'
    return response
