import json
import re

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse

from .forms import InscriptionForm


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


class DesactiverCompteTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice', password='s3cret-pass')
        self.client.force_login(self.user)
        self.url = reverse('api:app:deactivate-account')

    def delete(self, password):
        return self.client.post(self.url, {'password': password}, content_type='application/json')

    def test_wrong_password_keeps_account(self):
        response = self.delete('wrong')
        self.assertEqual(response.json()['detail'], 'Mot de passe incorrect.')
        self.assertTrue(User.objects.get(username='alice').is_active)

    def test_wrong_passwords_are_throttled(self):
        for _ in range(5):
            self.delete('wrong')
        self.assertIn('Trop de tentatives', self.delete('s3cret-pass').json()['detail'])
        self.assertTrue(User.objects.get(username='alice').is_active)

    def test_correct_password_deactivates_and_keeps_data(self):
        self.user.profile.cv = 'https://res.cloudinary.com/demo/raw/upload/cv.pdf'
        self.user.profile.save()
        self.assertEqual(self.delete('s3cret-pass').status_code, 204)
        self.assertNotIn('_auth_user_id', self.client.session)
        user = User.objects.get(username='alice')
        self.assertFalse(user.is_active)
        self.assertEqual(user.profile.cv, 'https://res.cloudinary.com/demo/raw/upload/cv.pdf')
        self.assertFalse(self.client.login(username='alice', password='s3cret-pass'))
        self.assertEqual(self.client.get(reverse('profiles:page_publique', args=['alice'])).status_code, 404)

    def test_superuser_cannot_self_delete(self):
        admin = User.objects.create_superuser('root', 'root@example.com', 'pw')
        self.client.force_login(admin)
        self.delete('pw')
        self.assertTrue(User.objects.get(username='root').is_active)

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


class AdminLoginThrottleTests(TestCase):
    def test_admin_login_is_throttled_too(self):
        User.objects.create_superuser('root', 'root@example.com', 'adm1n-pass')
        admin_login = reverse('admin:login')
        for _ in range(5):
            self.client.post(admin_login, {'username': 'root', 'password': 'wrong'}, REMOTE_ADDR='10.0.0.9')
        self.client.post(admin_login, {'username': 'root', 'password': 'adm1n-pass'}, REMOTE_ADDR='10.0.0.9')
        self.assertNotIn('_auth_user_id', self.client.session)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class ResendVerificationTests(TestCase):
    def test_resend_verification_requires_post(self):
        self.client.force_login(User.objects.create_user('bob', email='bob@example.com'))
        url = reverse('api:app:resend-verification')
        self.assertEqual(self.client.get(url).status_code, 405)
        self.client.post(url)
        self.assertEqual(len(mail.outbox), 1)

    def test_resent_link_is_fresh_and_works_after_the_first_one_expired(self):
        from datetime import timedelta

        from django.utils import timezone

        from .models import EmailVerificationToken

        user = User.objects.create_user('dan', email='dan@example.com')
        old = EmailVerificationToken.objects.create(user=user)
        EmailVerificationToken.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=2))
        self.client.force_login(user)
        self.client.post(reverse('api:app:resend-verification'))

        link = re.search(r'https?://\S+/auth/verifier/\S+/', mail.outbox[0].body).group(0)
        self.assertNotIn(str(old.token), link)
        self.client.get(link)
        self.assertTrue(EmailVerificationToken.objects.get(user=user).verified)
