import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cvqr.settings')
django.setup()

from django.core.management import call_command
call_command('loaddata', 'backup_data.json')
print("✅ Données importées avec succès !")