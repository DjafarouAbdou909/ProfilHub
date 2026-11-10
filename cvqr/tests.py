from django.test import SimpleTestCase, override_settings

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
