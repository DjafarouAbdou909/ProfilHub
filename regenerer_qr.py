import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cvqr.settings')
os.environ['DATABASE_URL'] = 'TA_DATABASE_URL'
os.environ['RESEND_API_KEY'] = 'ta_cle'
os.environ['SECRET_KEY'] = 'nimportequoi123'

django.setup()

from qr.models import QRCode
import qrcode
from django.conf import settings
import os

for qr in QRCode.objects.all():
    url = f"https://profilhub.onrender.com/u/{qr.user.username}/"
    img = qrcode.make(url)
    path = os.path.join(settings.MEDIA_ROOT, 'qrcodes', f'qr_{qr.user.username}.png')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    print(f"✅ QR généré pour {qr.user.username}")