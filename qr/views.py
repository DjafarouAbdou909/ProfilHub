from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse, Http404
from django.contrib import messages
from .models import QRCode
from .utils import generer_qr_png, generer_qr_svg_bytes


@login_required
def mon_qrcode(request):
    """Affiche le QR code de l'utilisateur connecté."""
    qr_obj, created = QRCode.objects.get_or_create(
        user=request.user,
        defaults={'url_cible': f'{request.scheme}://{request.get_host()}/u/{request.user.username}/'}
    )

    # Régénérer si l'image est manquante
    if not qr_obj.image:
        _regenerer(request, qr_obj)

    return render(request, 'qr/mon_qrcode.html', {'qr': qr_obj})


@login_required
def regenerer_qrcode(request):
    """Régénère le QR code (utile si l'URL a changé)."""
    if request.method == 'POST':
        qr_obj, _ = QRCode.objects.get_or_create(user=request.user)
        _regenerer(request, qr_obj)
        messages.success(request, 'QR Code régénéré avec succès !')
    return redirect('qr:mon_qrcode')


@login_required
def telecharger_qr_png(request):
    """Télécharge le QR Code en PNG."""
    qr_obj = get_object_or_404(QRCode, user=request.user)

    if not qr_obj.image:
        _regenerer(request, qr_obj)

    response = HttpResponse(qr_obj.image.read(), content_type='image/png')
    response['Content-Disposition'] = f'attachment; filename="qr-{request.user.username}.png"'
    return response


@login_required
def telecharger_qr_svg(request):
    """Génère et télécharge le QR Code en SVG à la volée."""
    qr_obj = get_object_or_404(QRCode, user=request.user)
    svg_bytes = generer_qr_svg_bytes(qr_obj.url_cible)

    response = HttpResponse(svg_bytes, content_type='image/svg+xml')
    response['Content-Disposition'] = f'attachment; filename="qr-{request.user.username}.svg"'
    return response


# ---- Utilitaire interne ----

def _regenerer(request, qr_obj):
    """Régénère le fichier PNG du QR code."""
    url = f'{request.scheme}://{request.get_host()}/u/{request.user.username}/'
    qr_obj.url_cible = url

    # Supprimer l'ancien fichier si existant
    if qr_obj.image:
        try:
            qr_obj.image.delete(save=False)
        except Exception:
            pass

    image_file = generer_qr_png(url)
    qr_obj.image.save(f'qr_{request.user.username}.png', image_file, save=False)
    qr_obj.save()
