from django.db import migrations

def fix_site(apps, schema_editor):
    Site = apps.get_model('sites', 'Site')
    Site.objects.update_or_create(
        id=1,
        defaults={
            'domain': 'profilhub.onrender.com',
            'name': 'ProfilHub'
        }
    )

class Migration(migrations.Migration):

    dependencies = [
        ('profiles', '0002_alter_profile_bio'),
        ('sites', '0002_alter_domain_unique'),
    ]

    operations = [
        migrations.RunPython(fix_site),
    ]