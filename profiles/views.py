import logging
from urllib.parse import urlencode, urlsplit

from django.conf import settings
from django.contrib.auth.models import User
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.templatetags.static import static

from users.models import VERIFIED, is_email_verified

from .models import Profile
from .patterns import module_field_svg
from .services import is_local_media_url
from analytics.models import Scan
from analytics.utils import EVENT_RE, enregistrer_scan
from notifications.utils import envoyer_notification_scan

logger = logging.getLogger(__name__)

def _visible_owner(request, username):
    """The profile owner, if their profile is published or they are the viewer."""
    if request.user.is_authenticated and request.user.username == username and request.user.is_active:
        return request.user
    return get_object_or_404(User, username=username, is_active=True, **VERIFIED)


def page_publique(request, username):
    user = get_object_or_404(User, username=username, is_active=True)
    profile = get_object_or_404(Profile, user=user)
    is_owner = request.user == user
    verified = is_email_verified(user)

    if not verified and not is_owner:
        response = render(request, 'profiles/profil_inactif.html', {'hero_art': module_field_svg('ProfilHub')}, status=404)
        response['X-Robots-Tag'] = 'noindex'
        return response

    if not is_owner:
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
        'is_owner': is_owner,
        'verified': verified,
        'first_name': profile.get_display_name().split()[0],
        'canonical_url': f'{settings.SITE_URL}{profile.get_absolute_url()}',
        'share_description': _share_description(profile),
        'share_image': profile.photo if (profile.photo or '').startswith('https://')
        else f'{settings.SITE_URL}{static("image.png")}',
        'links': _public_links(profile),
        'hero_art': module_field_svg(user.username),
        # The first available action is the primary button.
        'primary_action': next((name for name, ok in (
            ('cv', profile.has_cv()), ('call', profile.telephone_contact), ('mail', profile.email_contact),
        ) if ok), ''),
        'cv_preview_url': _cv_preview_url(profile.cv),
        'visitor_prefill': _visitor_prefill(request.user, user),
    })


def _share_description(profile):
    """Text shown in link previews (WhatsApp, LinkedIn...)."""
    if profile.bio:
        bio = ' '.join(profile.bio.split())
        return bio if len(bio) <= 160 else bio[:157].rstrip() + '…'
    role = ' · '.join(filter(None, [profile.poste, profile.localisation]))
    return f'{role}. CV et liens professionnels sur ProfilHub.' if role else 'CV et liens professionnels sur ProfilHub.'


def _public_links(profile):
    links = []
    for kind, label, url in (
        ('linkedin', 'LinkedIn', profile.linkedin),
        ('github', 'GitHub', profile.github),
        ('portfolio', 'Portfolio', profile.portfolio),
    ):
        if url:
            parts = urlsplit(url)
            shown = (parts.netloc.removeprefix('www.') + parts.path).rstrip('/')
            links.append({'kind': kind, 'label': label, 'url': url, 'shown': shown})
    return links


def _cv_preview_url(cv):
    if is_local_media_url(cv):
        return cv
    return f'https://docs.google.com/viewer?{urlencode({"url": cv, "embedded": "true"})}' if cv else ''


def _visitor_prefill(viewer, owner):
    """Name and email to prefill the contact form for a logged-in visitor."""
    if not viewer.is_authenticated or viewer == owner:
        return {}
    profile = getattr(viewer, 'profile', None)
    # Real names only: a username would not pass the visitor name validation.
    nom = (profile.full_name if profile else '') or viewer.get_full_name()
    return {'nom': nom.strip(), 'email': viewer.email}


def telecharger_cv(request, username):
    user = _visible_owner(request, username)
    profile = get_object_or_404(Profile, user=user)
    cv_url = str(profile.cv or '')
    if not (cv_url.startswith('https://') or is_local_media_url(cv_url)):
        raise Http404('Aucun CV disponible.')
    return redirect(cv_url)
