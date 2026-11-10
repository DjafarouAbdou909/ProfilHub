from django.core.management.base import BaseCommand

from api.models import PartnerApiKey


class Command(BaseCommand):
    help = 'Crée une clé API partenaire et affiche la clé (une seule fois).'

    def add_arguments(self, parser):
        parser.add_argument('name', help='Nom du partenaire')
        parser.add_argument('--email', default='', help='Email de contact du partenaire')
        parser.add_argument('--rate', type=int, default=1000, help='Requêtes par heure')

    def handle(self, *args, name, email, rate, **options):
        key, clear_key = PartnerApiKey.generate(name=name, contact_email=email, requests_per_hour=rate)
        key.save()
        self.stdout.write(self.style.SUCCESS(f'Clé créée pour {name} (préfixe {key.prefix}).'))
        self.stdout.write(clear_key)
        self.stdout.write(self.style.WARNING('Conservez-la : elle ne sera plus affichée.'))
