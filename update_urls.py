import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cvqr.settings')
os.environ['DATABASE_URL'] = 'postgresql://cvqr_db_qzij_user:iRIm4AZGGI8K7UQStlVbhPCmAXl4vASf@dpg-d7vi52jrjlhs73dpcta0-a.oregon-postgres.render.com/cvqr_db_qzij'

django.setup()

from qr.models import QRCode

ancien = 'https://cvqrcodec1.pythonanywhere.com'
nouveau = 'https://profilhub.onrender.com'

qrcodes = QRCode.objects.filter(url_cible__contains=ancien)
count = qrcodes.count()
print(f"{count} QR codes à mettre à jour")

for qr in qrcodes:
    qr.url_cible = qr.url_cible.replace(ancien, nouveau)
    qr.save()

print("✅ URLs mises à jour !")