import logging
import re

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.http import Http404, HttpResponse
from django.shortcuts import get_object_or_404, redirect, render

from .models import Profile
from .services import UploadError, is_request_too_large, save_profile_form
from .forms import MAX_PROFILE_REQUEST_SIZE, ProfileForm
from analytics.models import Scan
from analytics.utils import enregistrer_scan
from users.models import EmailVerificationToken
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


@login_required
def dashboard(request):
    from analytics.utils import get_stats
    from notifications.models import Notification
    profile, _ = Profile.objects.get_or_create(user=request.user)
    stats = get_stats(request.user)
    notifs_non_lues = Notification.objects.filter(user=request.user, lu=False).count()
    try:
        email_verifie = request.user.email_token.verified
    except EmailVerificationToken.DoesNotExist:
        email_verifie = False
    return render(request, 'profiles/dashboard.html', {
        'profile': profile,
        'profile_url': request.build_absolute_uri(profile.get_absolute_url()),
        'stats': stats,
        'notifs_non_lues': notifs_non_lues,
        'email_verifie': email_verifie,
    })


@login_required
def modifier_profil(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)
    if request.method == 'POST':
        # Reject oversized bodies before Django reads and buffers the upload.
        if is_request_too_large(request, MAX_PROFILE_REQUEST_SIZE):
            messages.error(request, 'Fichiers trop volumineux (photo 2 Mo, CV 5 Mo maximum).')
            form = ProfileForm(instance=profile)
            return render(request, 'profiles/modifier_profil.html', {'form': form, 'profile': profile}, status=413)
        form = ProfileForm(request.POST, request.FILES, instance=profile)
        if form.is_valid():
            try:
                save_profile_form(form, request.user)
            except UploadError as exc:
                form.add_error(None, str(exc))
            else:
                messages.success(request, 'Profil mis à jour avec succès !')
                return redirect('profiles:dashboard')
        messages.error(request, 'Veuillez corriger les erreurs ci-dessous.')
    else:
        form = ProfileForm(instance=profile)
    return render(request, 'profiles/modifier_profil.html', {'form': form, 'profile': profile})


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
