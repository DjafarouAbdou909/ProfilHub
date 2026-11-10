import re

from django.contrib.auth.models import User
from django.test import SimpleTestCase, TestCase, override_settings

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
        self.owner = User.objects.create_user('owner')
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
    def setUp(self):
        self.user = User.objects.create_user('alice')

    def test_requires_login(self):
        response = self.client.get('/app/statistiques')
        self.assertRedirects(response, '/auth/login/?next=/app/statistiques', fetch_redirect_response=False)

    def test_serves_built_assets_for_every_client_route(self):
        self.client.force_login(self.user)
        for url in ('/app/', '/app/profil', '/app/statistiques', '/app/n-importe-quoi'):
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200, url)
            html = response.content.decode()
            self.assertRegex(html, r'<script type="module" src="/static/app/assets/main-[\w-]+\.js">')
            self.assertNotIn("'unsafe-inline'", response['Content-Security-Policy'].split('script-src')[1].split(';')[0])

    def test_login_redirects_to_app(self):
        User.objects.create_user('bob', password='s3cret-pass')
        response = self.client.post('/auth/login/', {'username': 'bob', 'password': 's3cret-pass'})
        self.assertEqual(response['Location'], '/app/')
