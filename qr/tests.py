from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from django.urls import reverse

from users.testing import verify


@override_settings(SITE_URL='https://profilhub.example')
class QRCodeTests(TestCase):
    def setUp(self):
        self.user = verify(User.objects.create_user('alice'))

    def test_signal_encodes_valid_tagged_url(self):
        self.assertEqual(self.user.qrcode.url_cible, 'https://profilhub.example/u/alice/?src=qr')

    def test_stale_url_is_resynced(self):
        self.user.qrcode.url_cible = 'https://https://old.example/u/alice/'
        self.user.qrcode.save()
        self.client.force_login(self.user)
        response = self.client.get(reverse('qr:image'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'image/png')
        self.user.qrcode.refresh_from_db()
        self.assertEqual(self.user.qrcode.url_cible, 'https://profilhub.example/u/alice/?src=qr')

    def test_downloads(self):
        self.client.force_login(self.user)
        png = self.client.get(reverse('qr:dl_png'))
        svg = self.client.get(reverse('qr:dl_svg'))
        self.assertTrue(png.content.startswith(b'\x89PNG'))
        self.assertIn(b'<svg', svg.content)

    def test_event_qr_codes_are_tagged(self):
        from unittest import mock

        self.client.force_login(self.user)
        with mock.patch('qr.views.generer_qr_png_bytes', return_value=b'png') as render:
            response = self.client.get(reverse('qr:dl_png'), {'event': 'Salon Tech  2026'})
        render.assert_called_once_with('https://profilhub.example/u/alice/?src=qr&event=Salon+Tech+2026')
        self.assertIn('qr-alice-salon-tech-2026.png', response['Content-Disposition'])
        self.assertEqual(self.client.get(reverse('qr:image'), {'event': '<script>'}).status_code, 400)
