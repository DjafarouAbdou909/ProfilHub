from functools import wraps
from urllib.parse import urlencode

from django.contrib.auth.decorators import login_required
from django.http import HttpResponse, HttpResponseBadRequest
from django.utils.text import slugify

from analytics.utils import EVENT_RE
from users.models import is_email_verified

from .models import QRCode
from .utils import build_profile_qr_url, generer_qr_png_bytes, generer_qr_svg_bytes


def get_qrcode(user):
    """Return the user's QR code, keeping its target URL up to date."""
    url = build_profile_qr_url(user.username)
    qr_obj, created = QRCode.objects.get_or_create(user=user, defaults={'url_cible': url})
    if not created and qr_obj.url_cible != url:
        qr_obj.url_cible = url
        qr_obj.save(update_fields=['url_cible', 'updated_at'])
    return qr_obj


def verified_required(view):
    """The QR code leads to the public page, which needs a confirmed email."""
    @login_required
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not is_email_verified(request.user):
            return HttpResponse('Confirmez votre adresse email pour activer votre QR code.', status=403,
                                content_type='text/plain; charset=utf-8')
        return view(request, *args, **kwargs)
    return wrapper


def _target(request):
    """The QR target URL and a file name suffix, tagged with an optional ?event= label."""
    url = get_qrcode(request.user).url_cible
    event = ' '.join(request.GET.get('event', '').split())
    if not event:
        return url, ''
    if not EVENT_RE.fullmatch(event):
        return None, ''
    return f'{url}&{urlencode({"event": event})}', '-' + slugify(event)


def _invalid_event():
    return HttpResponseBadRequest("Nom d'événement invalide : 40 caractères au plus, lettres, chiffres, espaces et tirets.",
                                  content_type='text/plain; charset=utf-8')


@verified_required
def image_qr(request):
    """QR code preview, generated on the fly."""
    url, _ = _target(request)
    if url is None:
        return _invalid_event()
    response = HttpResponse(generer_qr_png_bytes(url), content_type='image/png')
    response['Cache-Control'] = 'private, max-age=3600'
    return response


def _download(request, render, content_type, extension):
    url, suffix = _target(request)
    if url is None:
        return _invalid_event()
    response = HttpResponse(render(url), content_type=content_type)
    response['Content-Disposition'] = f'attachment; filename="qr-{request.user.username}{suffix}.{extension}"'
    return response


@verified_required
def telecharger_qr_png(request):
    return _download(request, generer_qr_png_bytes, 'image/png', 'png')


@verified_required
def telecharger_qr_svg(request):
    return _download(request, generer_qr_svg_bytes, 'image/svg+xml', 'svg')
