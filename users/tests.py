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


class DeconnexionTests(TestCase):
    def setUp(self):
        self.client.force_login(User.objects.create_user('alice'))
        self.url = reverse('users:deconnexion')

    def test_get_does_not_log_out(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)
        self.assertIn('_auth_user_id', self.client.session)

    def test_post_logs_out(self):
        self.assertRedirects(self.client.post(self.url), reverse('profiles:accueil'))
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_logout_requires_csrf_token(self):
        client = self.client_class(enforce_csrf_checks=True)
        client.force_login(User.objects.get(username='alice'))
        self.assertEqual(client.post(self.url).status_code, 403)
