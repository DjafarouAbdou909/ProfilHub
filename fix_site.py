import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cvqr.settings')
os.environ['DATABASE_URL'] = 'postgresql://cvqr_db_qzij_user:TACLÉ@dpg-d7vi52jrjlhs73dpcta0-a.oregon-postgres.render.com/cvqr_db_qzij'
os.environ['RESEND_API_KEY'] = 're_5sZjdcpN_HYP7SWT4RcaZ2CsGHroVZbi7'
os.environ['SECRET_KEY'] = 'x#9$kL2@mP5vQ8nR3wT6yU1iO4eA7sD0fG!hJ&bN*cX%zV^'

django.setup()

from django.contrib.sites.models import Site

site, created = Site.objects.update_or_create(
    id=1,
    defaults={
        'domain': 'profilhub.onrender.com',
        'name': 'ProfilHub'
    }
)
print(f"✅ Site {'créé' if created else 'mis à jour'} : {site.domain}")