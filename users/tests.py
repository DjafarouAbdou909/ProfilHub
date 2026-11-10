from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from .forms import InscriptionForm


class ConnexionTests(TestCase):
    def setUp(self):
        User.objects.create_user('alice', password='s3cret-pass')
        self.url = reverse('users:connexion')

    def login(self, next_url):
        return self.client.post(f'{self.url}?next={next_url}', {'username': 'alice', 'password': 's3cret-pass'})

    def test_rejects_external_next(self):
        self.assertEqual(self.login('https://evil.example/')['Location'], '/dashboard/')

    def test_accepts_local_next(self):
        self.assertEqual(self.login('/dashboard/stats/')['Location'], '/dashboard/stats/')


class InscriptionFormTests(TestCase):
    def test_email_uniqueness_is_case_insensitive(self):
        User.objects.create_user('alice', email='alice@example.com')
        form = InscriptionForm({
            'username': 'bob',
            'email': 'ALICE@example.com',
            'password1': 'Str0ng-pass-123',
            'password2': 'Str0ng-pass-123',
        })
        self.assertFalse(form.is_valid())
        self.assertIn('email', form.errors)
