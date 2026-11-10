from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.views.decorators.http import require_POST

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


@login_required
def mon_qrcode(request):
    """Affiche le QR code de l'utilisateur connecté."""
    return render(request, 'qr/mon_qrcode.html', {'qr': get_qrcode(request.user)})


@login_required
@require_POST
def regenerer_qrcode(request):
    """Resynchronise l'URL encodée dans le QR code."""
    get_qrcode(request.user)
    messages.success(request, 'QR Code régénéré avec succès !')
    return redirect('qr:mon_qrcode')


@login_required
def image_qr(request):
    """Sert l'image PNG du QR code (générée à la volée, sans stockage)."""
    qr_obj = get_qrcode(request.user)
    response = HttpResponse(generer_qr_png_bytes(qr_obj.url_cible), content_type='image/png')
    response['Cache-Control'] = 'private, max-age=3600'
    return response


@login_required
def telecharger_qr_png(request):
    """Télécharge le QR Code en PNG."""
    qr_obj = get_qrcode(request.user)
    response = HttpResponse(generer_qr_png_bytes(qr_obj.url_cible), content_type='image/png')
    response['Content-Disposition'] = f'attachment; filename="qr-{request.user.username}.png"'
    return response


@login_required
def telecharger_qr_svg(request):
    """Télécharge le QR Code en SVG."""
    qr_obj = get_qrcode(request.user)
    response = HttpResponse(generer_qr_svg_bytes(qr_obj.url_cible), content_type='image/svg+xml')
    response['Content-Disposition'] = f'attachment; filename="qr-{request.user.username}.svg"'
    return response
