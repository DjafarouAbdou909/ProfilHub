import qrcode
import qrcode.image.svg
import io
import os
from django.core.files.base import ContentFile
from django.conf import settings


def generer_qr_png(url: str) -> ContentFile:
    """Génère un QR Code PNG et retourne un ContentFile Django."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image(fill_color='black', back_color='white')

    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)

    return ContentFile(buffer.read(), name='qrcode.png')


def generer_qr_svg_bytes(url: str) -> bytes:
    """Génère un QR Code SVG et retourne les bytes bruts."""
    factory = qrcode.image.svg.SvgPathImage
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        image_factory=factory,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image()
    buffer = io.BytesIO()
    img.save(buffer)
    buffer.seek(0)
    return buffer.read()
