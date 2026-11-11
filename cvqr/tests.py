import re

from django.contrib.auth.models import User
from django.test import Client, SimpleTestCase, TestCase, override_settings

from users.testing import verify

from .email_backend import render_html


@override_settings(SITE_URL='https://profilhub.example')
class RenderHtmlTests(SimpleTestCase):
    def test_escapes_markup(self):
        self.assertIn('&lt;script&gt;', render_html('<script>alert(1)</script>'))

    def test_links_only_own_site(self):
        html = render_html('Reset: https://profilhub.example/auth/x/\nEvil: https://evil.example/login')
        self.assertIn('<a href="https://profilhub.example/auth/x/">', html)
        self.assertNotIn('href="https://evil.example', html)

    def test_lookalike_host_is_not_linked(self):
        self.assertNotIn('<a ', render_html('https://profilhub.example.evil.com/x'))


class StrictCspTests(TestCase):
    """Every page must work under a nonce-based CSP without 'unsafe-inline'."""

    ANONYMOUS_PAGES = ['/', '/auth/login/', '/auth/inscription/', '/auth/password-reset/', '/u/owner/']
    USER_PAGES = ['/app/', '/app/statistiques', '/u/owner/']
    ADMIN_PAGES = ['/mypanel/']

    def setUp(self):
        self.owner = verify(User.objects.create_user('owner'))
        self.visitor = User.objects.create_user('visitor')
        self.admin = User.objects.create_superuser('root', 'root@example.com', 'pw')

    def assert_strict_csp(self, url):
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200, url)
        policy = response['Content-Security-Policy']
        self.assertNotIn("'unsafe-inline'", policy.split('script-src')[1].split(';')[0], url)
        match = re.search(r"'nonce-([^']+)'", policy)
        nonce = match.group(1) if match else None
        html = response.content.decode()
        for tag in re.findall(r'<script\b[^>]*>', html):
            # JSON data blocks are never executed, so they need no nonce.
            if 'src=' not in tag and 'application/json' not in tag:
                self.assertIsNotNone(nonce, f'{url}: inline script but no nonce in the policy')
                self.assertIn(f'nonce="{nonce}"', tag, f'{url}: {tag}')
        self.assertIsNone(re.search(r'<[^>]+\son[a-z]+\s*=', html), f'{url}: inline event handler')

    def test_anonymous_pages(self):
        for url in self.ANONYMOUS_PAGES:
            self.assert_strict_csp(url)

    def test_user_pages(self):
        self.client.force_login(self.visitor)
        self.client.force_login(self.owner)
        for url in self.USER_PAGES:
            self.assert_strict_csp(url)
        self.client.force_login(self.visitor)
        self.assert_strict_csp('/u/owner/')

    def test_admin_pages(self):
        self.client.force_login(self.admin)
        for url in self.ADMIN_PAGES + [f'/mypanel/user/{self.owner.pk}/']:
            self.assert_strict_csp(url)


class SpaTests(TestCase):
    ROUTES = (
        '/', '/auth/login/', '/auth/inscription/', '/auth/password-reset/',
        '/auth/password-reset-confirm/MQ/abc-123/', '/app/', '/app/statistiques', '/mypanel/',
    )

    def test_serves_built_assets_on_every_route(self):
        for route in self.ROUTES:
            response = self.client.get(route)
            self.assertEqual(response.status_code, 200, route)
            self.assertRegex(response.content.decode(), r'<script type="module" src="/static/app/assets/main-[\w-]+\.js">')

    def test_only_the_landing_page_is_indexable(self):
        self.assertNotContains(self.client.get('/'), 'noindex')
        self.assertContains(self.client.get('/app/'), 'noindex')
        self.assertContains(self.client.get('/auth/login/'), 'noindex')

    def test_private_data_requires_login(self):
        self.assertEqual(self.client.get('/api/app/me/').status_code, 403)


class RedirectToCanonicalOriginTests(TestCase):
    @override_settings(REDIRECT_TO='https://profilhub.example')
    def test_redirects_every_path_permanently(self):
        # The middleware reads the setting when the handler is built, hence a fresh client.
        response = Client().get('/u/alice/?src=qr')
        self.assertEqual(response.status_code, 301)
        self.assertEqual(response['Location'], 'https://profilhub.example/u/alice/?src=qr')

    def test_disabled_by_default(self):
        self.assertEqual(self.client.get('/u/nobody/').status_code, 404)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend', SITE_URL='https://profilhub.example')
class TransactionalEmailTests(TestCase):
    def test_emails_have_text_and_html_with_escaped_user_content(self):
        from django.contrib.auth.models import User
        from django.core import mail

        from .emails import send_email

        user = User.objects.create_user('amy', email='amy@example.com')
        visitor = type('Visitor', (), {'nom': '<b>Eve</b>', 'telephone': '+225 07', 'email': '', 'message': ''})
        send_email('visitor', user.email, 'Test', {'name': 'Amy', 'visitor': visitor, 'link': 'https://profilhub.example/app/visiteurs'})
        message = mail.outbox[0]
        html = message.alternatives[0][0]
        self.assertIn('<b>Eve</b>', message.body)
        self.assertIn('&lt;b&gt;Eve&lt;/b&gt;', html)
        self.assertNotIn('<b>Eve</b>', html)
        self.assertIn('href="https://profilhub.example/app/visiteurs"', html)
        self.assertIn('href="tel:+22507"', html)

    def test_greeting_prefers_the_profile_first_name(self):
        from django.contrib.auth.models import User

        from .emails import first_name

        user = User.objects.create_user('amy99')
        self.assertEqual(first_name(user), 'amy99')
        user.profile.full_name = 'Amy Kouassi'
        self.assertEqual(first_name(user), 'Amy')
