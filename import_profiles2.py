import os
import django
import json

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cvqr.settings')
os.environ['DATABASE_URL'] = 'postgresql://cvqr_db_qzij_user:iRIm4AZGGI8K7UQStlVbhPCmAXl4vASf@dpg-d7vi52jrjlhs73dpcta0-a.oregon-postgres.render.com/cvqr_db_qzij'
os.environ['RESEND_API_KEY'] = 're_5sZjdcpN_HYP7SWT4RcaZ2CsGHroVZbi7'
os.environ['SECRET_KEY'] = 'x#9$kL2@mP5vQ8nR3wT6yU1iO4eA7sD0fG!hJ&bN*cX%zV^'
os.environ['CLOUDINARY_CLOUD_NAME'] = 'dkmtizipc'
os.environ['CLOUDINARY_API_KEY'] = '745487293638122'
os.environ['CLOUDINARY_API_SECRET'] = 'barO4O_5OVCG4wkhdADyXoKtoMg'

django.setup()

from django.contrib.auth.models import User
from profiles.models import Profile

# Charger le backup des profils depuis PythonAnywhere
with open('/home/djafarou-abdou/Downloads/profiles_backup.json', 'r') as f:
    profiles_data = json.load(f)

# Charger le backup complet depuis PythonAnywhere (pas celui qu'on a créé)
# On va récupérer directement depuis pythonanywhere
# Mapping email -> username depuis la nouvelle BDD
email_to_user = {}
for user in User.objects.all():
    email_to_user[user.email] = user

print(f"✅ {len(email_to_user)} users dans la BDD")

for item in profiles_data:
    fields = item['fields']
    email = fields.get('email_contact', '')
    
    user = email_to_user.get(email)
    if not user:
        print(f"❌ Pas de user pour email {email}")
        continue

    profile, _ = Profile.objects.get_or_create(user=user)
    profile.full_name = fields.get('full_name', '')
    profile.bio = fields.get('bio', '')
    profile.poste = fields.get('poste', '')
    profile.localisation = fields.get('localisation', '')
    profile.email_contact = email
    profile.linkedin = fields.get('linkedin', '')
    profile.github = fields.get('github', '')
    profile.portfolio = fields.get('portfolio', '')
    profile.save()
    print(f"✅ {user.username} mis à jour")

print("✅ Import terminé !")