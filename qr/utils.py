import io

import qrcode
import qrcode.image.svg
from django.conf import settings
from django.urls import reverse


def build_profile_qr_url(username: str) -> str:
    """Absolute public profile URL encoded in QR codes, tagged as a QR source."""
    path = reverse('profiles:page_publique', kwargs={'username': username})
    return f'{settings.SITE_URL}{path}?src=qr'


def _build_qr(url: str, **kwargs) -> qrcode.QRCode:
    qr = qrcode.QRCode(
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
        **kwargs,
    )
    qr.add_data(url)
    qr.make(fit=True)
    return qr


def generer_qr_png_bytes(url: str) -> bytes:
    """Génère un QR Code PNG et retourne les bytes bruts."""
    img = _build_qr(url).make_image(fill_color='black', back_color='white')
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    return buffer.getvalue()


def generer_qr_svg_bytes(url: str) -> bytes:
    """Génère un QR Code SVG et retourne les bytes bruts."""
    img = _build_qr(url, image_factory=qrcode.image.svg.SvgPathImage).make_image()
    buffer = io.BytesIO()
    img.save(buffer)
    return buffer.getvalue()
