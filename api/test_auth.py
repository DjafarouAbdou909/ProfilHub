import re

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse


def url(name):
    return reverse(f'api:app:{name}')


class SessionTests(TestCase):
    def test_anonymous_session_sets_csrf_cookie(self):
        response = self.client.get(url('session'))
        self.assertEqual(response.json(), {'authenticated': False, 'user': None})
        self.assertIn('csrftoken', response.cookies)

    def test_authenticated_session_returns_user(self):
        self.client.force_login(User.objects.create_user('alice'))
        data = self.client.get(url('session')).json()
        self.assertTrue(data['authenticated'])
        self.assertEqual(data['user']['username'], 'alice')


class LoginTests(TestCase):
    def setUp(self):
        User.objects.create_user('alice', password='s3cret-pass')

    def login(self, password='s3cret-pass', next_url=None, client=None):
        body = {'username': 'alice', 'password': password}
        if next_url:
            body['next'] = next_url
        return (client or self.client).post(url('login'), body, content_type='application/json')

    def test_login_and_safe_next(self):
        self.assertEqual(self.login(next_url='/app/statistiques').json(), {'next': '/app/statistiques'})
        self.assertIn('_auth_user_id', self.client.session)

    def test_rejects_external_next(self):
        self.assertEqual(self.login(next_url='https://evil.example/').json()['next'], '/app/')
        self.assertEqual(self.login(next_url='//evil.example/').json()['next'], '/app/')

    def test_wrong_password(self):
        response = self.login('wrong')
        self.assertEqual(response.status_code, 400)
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_lockout(self):
        for _ in range(5):
            self.login('wrong')
        response = self.login()
        self.assertIn('Trop de tentatives', response.json()['detail'])
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_targeted_failures_do_not_lock_out_other_ips(self):
        for _ in range(5):
            self.client.post(url('login'), {'username': 'alice', 'password': 'wrong'},
                             content_type='application/json', REMOTE_ADDR='10.0.0.1')
        response = self.client.post(url('login'), {'username': 'alice', 'password': 's3cret-pass'},
                                    content_type='application/json', REMOTE_ADDR='10.0.0.2')
        self.assertEqual(response.status_code, 200)

    def test_anonymous_post_requires_csrf(self):
        client = self.client_class(enforce_csrf_checks=True)
        self.assertEqual(self.login(client=client).status_code, 403)
        client.get(url('session'))
        token = client.cookies['csrftoken'].value
        response = client.post(url('login'), {'username': 'alice', 'password': 's3cret-pass'},
                               content_type='application/json', HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code, 200)

    def test_logout(self):
        self.login()
        self.assertEqual(self.client.post(url('logout')).status_code, 204)
        self.assertNotIn('_auth_user_id', self.client.session)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class SignupTests(TestCase):
    def signup(self, **overrides):
        body = {'username': 'bob', 'email': 'bob@example.com',
                'password1': 'Str0ng-pass-123', 'password2': 'Str0ng-pass-123', **overrides}
        return self.client.post(url('signup'), body, content_type='application/json')

    def test_signup_logs_in_and_sends_verification(self):
        response = self.signup()
        self.assertEqual(response.status_code, 201)
        self.assertIn('_auth_user_id', self.client.session)
        self.assertEqual(len(mail.outbox), 1)

    def test_validation_errors(self):
        errors = self.signup(password2='different').json()['errors']
        self.assertIn('password2', errors)

    def test_failed_attempts_are_throttled_without_revealing_emails(self):
        User.objects.create_user('alice', email='alice@example.com')
        for i in range(20):
            self.signup(username='', email=f'probe{i}@example.com')
        response = self.signup(email='alice@example.com')
        self.assertEqual(response.status_code, 429)
        self.assertNotIn('errors', response.json())


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class PasswordResetTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice', email='alice@example.com', password='old-pass-123')

    def request_reset(self, email='alice@example.com'):
        return self.client.post(url('password-reset'), {'email': email}, content_type='application/json')

    def test_same_answer_for_unknown_email(self):
        self.assertEqual(self.request_reset().json(), self.request_reset('nobody@example.com').json())
        self.assertEqual(len(mail.outbox), 1)

    def test_limited_per_email(self):
        for _ in range(5):
            self.assertEqual(self.request_reset().status_code, 200)
        self.assertEqual(len(mail.outbox), 3)

    def test_full_reset_flow_through_emailed_link(self):
        self.request_reset()
        uid, token = re.search(r'/auth/password-reset-confirm/([^/]+)/([^/]+)/', mail.outbox[0].body).groups()
        self.assertTrue(self.client.post(url('password-reset-validate'), {'uid': uid, 'token': token},
                                         content_type='application/json').json()['valid'])
        response = self.client.post(url('password-reset-confirm'), {
            'uid': uid, 'token': token, 'new_password1': 'N3w-pass-456', 'new_password2': 'N3w-pass-456',
        }, content_type='application/json')
        self.assertEqual(response.status_code, 204)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('N3w-pass-456'))
        # The link is single-use.
        self.assertFalse(self.client.post(url('password-reset-validate'), {'uid': uid, 'token': token},
                                          content_type='application/json').json()['valid'])

    @override_settings(SITE_URL='https://profilhub.example')
    def test_reset_link_uses_public_address(self):
        self.request_reset()
        self.assertIn('https://profilhub.example/auth/password-reset-confirm/', mail.outbox[0].body)
        html, mimetype = mail.outbox[0].alternatives[0]
        self.assertEqual(mimetype, 'text/html')
        self.assertIn('href="https://profilhub.example/auth/password-reset-confirm/', html)

    def test_invalid_link(self):
        response = self.client.post(url('password-reset-confirm'), {
            'uid': 'xx', 'token': 'bad', 'new_password1': 'N3w-pass-456', 'new_password2': 'N3w-pass-456',
        }, content_type='application/json')
        self.assertEqual(response.status_code, 400)


class AdminApiTests(TestCase):
    def test_superuser_only(self):
        user = User.objects.create_user('alice')
        self.client.force_login(user)
        self.assertEqual(self.client.get(url('admin-overview')).status_code, 403)
        self.client.force_login(User.objects.create_superuser('root', 'root@example.com', 'pw'))
        overview = self.client.get(url('admin-overview')).json()
        self.assertEqual(overview['users']['total'], 2)
        detail = self.client.get(reverse('api:app:admin-user', args=[user.pk])).json()
        self.assertEqual(detail['username'], 'alice')
