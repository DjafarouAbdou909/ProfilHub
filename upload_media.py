import os
import django
import cloudinary
import cloudinary.uploader

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cvqr.settings')
os.environ['DATABASE_URL'] = 'postgresql://cvqr_db_qzij_user:iRIm4AZGGI8K7UQStlVbhPCmAXl4vASf@dpg-d7vi52jrjlhs73dpcta0-a.oregon-postgres.render.com/cvqr_db_qzij'
os.environ['RESEND_API_KEY'] = 're_5sZjdcpN_HYP7SWT4RcaZ2CsGHroVZbi7'
os.environ['SECRET_KEY'] = 'x#9$kL2@mP5vQ8nR3wT6yU1iO4eA7sD0fG!hJ&bN*cX%zV^'
os.environ['CLOUDINARY_CLOUD_NAME'] = 'dkmtizipc'
os.environ['CLOUDINARY_API_KEY'] = '745487293638122'
os.environ['CLOUDINARY_API_SECRET'] = 'barO4O_5OVCG4wkhdADyXoKtoMg'

django.setup()

cloudinary.config(
    cloud_name='dkmtizipc',
    api_key='745487293638122',
    api_secret='barO4O_5OVCG4wkhdADyXoKtoMg'
)

from django.contrib.auth.models import User
from profiles.models import Profile

MEDIA_PATH = '/home/djafarou-abdou/Downloads/media/profiles'

vrais_users = set(User.objects.values_list('username', flat=True))
print(f"✅ {len(vrais_users)} utilisateurs dans la BDD")

for username in os.listdir(MEDIA_PATH):
    if username not in vrais_users:
        print(f"❌ {username} ignoré")
        continue

    user_path = os.path.join(MEDIA_PATH, username)
    profile = Profile.objects.filter(user__username=username).first()
    if not profile:
        print(f"⚠️ Pas de profil pour {username}")
        continue

    # Upload photo
    avatar_path = os.path.join(user_path, 'avatar')
    if os.path.exists(avatar_path):
        avatars = [f for f in os.listdir(avatar_path) if not f.startswith('.')]
        if avatars:
            avatar_file = os.path.join(avatar_path, avatars[-1])
            try:
                result = cloudinary.uploader.upload(
                    avatar_file,
                    public_id=f"profiles/{username}/avatar",
                    overwrite=True
                )
                profile.photo = result['secure_url']
                print(f"✅ Photo uploadée pour {username}")
            except Exception as e:
                print(f"⚠️ Erreur photo {username}: {e}")

    # Upload CV
    cv_path = os.path.join(user_path, 'cv')
    if os.path.exists(cv_path):
        cvs = [f for f in os.listdir(cv_path) if not f.startswith('.')]
        if cvs:
            cv_file = os.path.join(cv_path, cvs[-1])
            try:
                result_cv = cloudinary.uploader.upload(
                    cv_file,
                    public_id=f"profiles/{username}/cv",
                    overwrite=True,
                    resource_type='raw'
                )
                profile.cv = result_cv['secure_url']
                print(f"✅ CV uploadé pour {username}")
            except Exception as e:
                print(f"⚠️ Erreur CV {username}: {e}")

    profile.save()

print("✅ Upload terminé !")