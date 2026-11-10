import json
import re
from unittest import mock

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse

from .forms import InscriptionForm


class ConnexionTests(TestCase):
    def setUp(self):
        User.objects.create_user('alice', password='s3cret-pass')
        self.url = reverse('users:connexion')

    def login(self, next_url):
        return self.client.post(f'{self.url}?next={next_url}', {'username': 'alice', 'password': 's3cret-pass'})

    def test_rejects_external_next(self):
        self.assertEqual(self.login('https://evil.example/')['Location'], '/app/')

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


class SupprimerCompteTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice', password='s3cret-pass')
        self.client.force_login(self.user)
        self.url = reverse('api:app:delete-account')

    def delete(self, password):
        return self.client.post(self.url, {'password': password}, content_type='application/json')

    def test_wrong_password_keeps_account(self):
        response = self.delete('wrong')
        self.assertEqual(response.json()['detail'], 'Mot de passe incorrect.')
        self.assertTrue(User.objects.filter(username='alice').exists())

    def test_wrong_passwords_are_throttled(self):
        for _ in range(5):
            self.delete('wrong')
        self.assertIn('Trop de tentatives', self.delete('s3cret-pass').json()['detail'])
        self.assertTrue(User.objects.filter(username='alice').exists())

    @mock.patch('users.services.cloudinary.uploader.destroy')
    def test_correct_password_deletes_account_and_files(self, destroy):
        self.assertEqual(self.delete('s3cret-pass').status_code, 204)
        self.assertFalse(User.objects.filter(username='alice').exists())
        self.assertEqual(destroy.call_count, 2)
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_superuser_cannot_self_delete(self):
        admin = User.objects.create_superuser('root', 'root@example.com', 'pw')
        self.client.force_login(admin)
        self.delete('pw')
        self.assertTrue(User.objects.filter(username='root').exists())

    def test_old_page_redirects_to_app(self):
        self.assertRedirects(self.client.get('/auth/supprimer-compte/'), '/app/compte', fetch_redirect_response=False)


class VerificationFlowTests(TestCase):
    def test_success_message_reaches_the_app(self):
        from .models import EmailVerificationToken

        user = User.objects.create_user('carol')
        token = EmailVerificationToken.objects.create(user=user)
        self.client.force_login(user)
        response = self.client.get(reverse('users:verifier_email', args=[token.token]), follow=True)
        self.assertEqual(response.request['PATH_INFO'], '/app/')
        messages = json.loads(re.search(
            r'<script id="django-messages" type="application/json">(.*?)</script>', response.content.decode()
        ).group(1))
        self.assertEqual(messages, [{'level': 'success', 'message': 'Votre compte est maintenant vérifié !'}])


class LoginThrottleTests(TestCase):
    def setUp(self):
        User.objects.create_user('alice', password='s3cret-pass')
        self.url = reverse('users:connexion')

    def attempt(self, password, ip='10.0.0.1'):
        return self.client.post(self.url, {'username': 'alice', 'password': password}, REMOTE_ADDR=ip)

    def test_locks_after_repeated_failures_even_with_right_password(self):
        for _ in range(5):
            self.attempt('wrong')
        response = self.attempt('s3cret-pass')
        self.assertEqual(response.status_code, 429)
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_other_ip_is_not_locked_out_by_targeted_failures(self):
        for _ in range(5):
            self.attempt('wrong', ip='10.0.0.1')
        self.assertEqual(self.attempt('s3cret-pass', ip='10.0.0.2').status_code, 302)

    def test_admin_login_is_throttled_too(self):
        User.objects.create_superuser('root', 'root@example.com', 'adm1n-pass')
        admin_login = reverse('admin:login')
        for _ in range(5):
            self.client.post(admin_login, {'username': 'root', 'password': 'wrong'}, REMOTE_ADDR='10.0.0.9')
        self.client.post(admin_login, {'username': 'root', 'password': 'adm1n-pass'}, REMOTE_ADDR='10.0.0.9')
        self.assertNotIn('_auth_user_id', self.client.session)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AbuseThrottleTests(TestCase):
    def test_password_reset_is_limited_per_email(self):
        User.objects.create_user('alice', email='alice@example.com', password='s3cret-pass')
        for _ in range(6):
            response = self.client.post(reverse('password_reset'), {'email': 'Alice@example.com'})
            self.assertRedirects(response, '/auth/password-reset/done/', fetch_redirect_response=False)
        self.assertEqual(len(mail.outbox), 3)

    def test_signup_is_limited_per_ip(self):
        url = reverse('users:inscription')
        for i in range(6):
            self.client.logout()
            self.client.post(url, {
                'username': f'user{i}', 'email': f'user{i}@example.com',
                'password1': 'Str0ng-pass-123', 'password2': 'Str0ng-pass-123',
            })
        self.assertEqual(User.objects.count(), 5)

    def test_resend_verification_requires_post(self):
        self.client.force_login(User.objects.create_user('bob', email='bob@example.com'))
        url = reverse('api:app:resend-verification')
        self.assertEqual(self.client.get(url).status_code, 405)
        self.client.post(url)
        self.assertEqual(len(mail.outbox), 1)


class SignupEnumerationTests(TestCase):
    def test_failed_attempts_are_limited_too(self):
        User.objects.create_user('alice', email='alice@example.com')
        url = reverse('users:inscription')
        payload = {'username': 'x', 'password1': 'Str0ng-pass-123', 'password2': 'Str0ng-pass-123'}
        for i in range(20):
            response = self.client.post(url, {**payload, 'email': f'probe{i}@example.com', 'username': ''})
            self.assertNotContains(response, 'Trop de tentatives')
        response = self.client.post(url, {**payload, 'email': 'alice@example.com'})
        self.assertContains(response, 'Trop de tentatives')
        self.assertNotContains(response, 'déjà utilisé')
