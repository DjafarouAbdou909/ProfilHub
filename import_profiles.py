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

with open('/home/djafarou-abdou/Downloads/profiles_backup.json', 'r') as f:
    profiles_data = json.load(f)

with open('/home/djafarou-abdou/Downloads/backup_data.json', 'r') as f:
    all_data = json.load(f)

# Mapping id -> username
users_map = {}
for item in all_data:
    if item.get('model') == 'auth.user':
        pk = item.get('pk') or item.get('id')
        users_map[pk] = item['fields']['username']

print(f"✅ {len(users_map)} users dans le mapping")

for item in profiles_data:
    fields = item['fields']
    old_user_id = fields['user']
    if isinstance(old_user_id, list):
        old_user_id = old_user_id[0]

    username = users_map.get(old_user_id)
    if not username:
        print(f"❌ Username introuvable pour id {old_user_id}")
        continue

    user = User.objects.filter(username=username).first()
    if not user:
        print(f"❌ {username} pas dans la nouvelle BDD")
        continue

    profile, _ = Profile.objects.get_or_create(user=user)
    profile.full_name = fields.get('full_name', '')
    profile.bio = fields.get('bio', '')
    profile.poste = fields.get('poste', '')
    profile.localisation = fields.get('localisation', '')
    profile.email_contact = fields.get('email_contact', '')
    profile.linkedin = fields.get('linkedin', '')
    profile.github = fields.get('github', '')
    profile.portfolio = fields.get('portfolio', '')
    profile.save()
    print(f"✅ {username} mis à jour")

print("✅ Import terminé !")