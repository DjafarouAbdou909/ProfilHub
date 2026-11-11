import io
import re
from unittest import mock

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image

from users.testing import verify

from .models import PartnerApiKey


@override_settings(SITE_URL='https://profilhub.example')
class PublicProfileApiTests(TestCase):
    def setUp(self):
        self.user = verify(User.objects.create_user('alice', email='alice@example.com'))
        profile = self.user.profile
        profile.full_name = 'Alice Kouassi'
        profile.poste = 'Développeuse'
        profile.cv = 'https://res.cloudinary.com/demo/raw/upload/cv.pdf'
        profile.save()
        self.key, self.clear_key = PartnerApiKey.generate(name='CamerInd', requests_per_hour=3)
        self.key.save()
        self.url = reverse('api:v1:profile', args=['alice'])

    def get(self, url=None, key=None):
        headers = {'HTTP_AUTHORIZATION': f'Api-Key {key or self.clear_key}'} if key is not False else {}
        return self.client.get(url or self.url, **headers)

    def test_returns_public_profile(self):
        data = self.get().json()
        self.assertEqual(data['display_name'], 'Alice Kouassi')
        self.assertEqual(data['title'], 'Développeuse')
        self.assertEqual(data['school'], '')
        self.assertEqual(data['cv_url'], 'http://testserver/u/alice/cv/')
        self.assertEqual(data['qr_code']['target_url'], 'https://profilhub.example/u/alice/?src=qr')
        self.assertEqual(data['qr_code']['png_url'], 'http://testserver/api/v1/profiles/alice/qr.png')

    def test_unverified_profile_is_not_exposed(self):
        self.user.email_token.verified = False
        self.user.email_token.save()
        self.assertEqual(self.get().status_code, 404)
        self.assertEqual(self.client.get(reverse('api:v1:profile-qr-png', args=['alice'])).status_code, 404)

    def test_does_not_expose_private_data(self):
        body = self.get().content.decode()
        self.assertNotIn('alice@example.com', body)  # account email
        self.assertNotIn('"id"', body)

    def test_requires_valid_active_key(self):
        self.assertEqual(self.get(key=False).status_code, 401)
        self.assertEqual(self.get(key='phk_00000000_nope').status_code, 401)
        self.key.is_active = False
        self.key.save()
        self.assertEqual(self.get().status_code, 401)

    def test_records_last_use(self):
        self.get()
        self.key.refresh_from_db()
        self.assertIsNotNone(self.key.last_used_at)

    def test_inactive_or_unknown_user_is_404(self):
        self.assertEqual(self.get(reverse('api:v1:profile', args=['nobody'])).status_code, 404)
        self.user.is_active = False
        self.user.save()
        self.assertEqual(self.get().status_code, 404)

    def test_quota_per_key(self):
        statuses = [self.get().status_code for _ in range(4)]
        self.assertEqual(statuses, [200, 200, 200, 429])

    def test_only_hash_is_stored(self):
        self.assertNotIn(self.clear_key, str(PartnerApiKey.objects.values().get()))


class QRCodeApiTests(TestCase):
    def setUp(self):
        verify(User.objects.create_user('alice'))

    def test_png_is_public_cacheable_and_resizable(self):
        response = self.client.get(reverse('api:v1:profile-qr-png', args=['alice']), {'size': 5000})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'image/png')
        self.assertIn('max-age', response['Cache-Control'])
        with Image.open(io.BytesIO(response.content)) as img:
            self.assertEqual(img.size, (1024, 1024))

    def test_svg(self):
        response = self.client.get(reverse('api:v1:profile-qr-svg', args=['alice']))
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'<svg', response.content)

    def test_unknown_user_is_404(self):
        self.assertEqual(self.client.get(reverse('api:v1:profile-qr-svg', args=['nobody'])).status_code, 404)

    @mock.patch('api.throttling.PublicImageThrottle.LIMIT', 2)
    def test_throttled_per_ip(self):
        url = reverse('api:v1:profile-qr-svg', args=['alice'])
        self.assertEqual([self.client.get(url).status_code for _ in range(3)], [200, 200, 429])


class ApiDocsTests(TestCase):
    def test_schema_documents_only_the_public_api(self):
        schema = self.client.get(reverse('api:schema')).content.decode()
        self.assertIn('/api/v1/profiles/{username}/', schema)
        self.assertNotIn('/dashboard/', schema)

    def test_swagger_ui_works_under_strict_csp(self):
        response = self.client.get(reverse('api:docs'))
        self.assertEqual(response.status_code, 200)
        self.assertNotIn('<script>', response.content.decode())
        self.assertEqual(self.client.get(reverse('api:docs'), {'script': ''}).status_code, 200)


class CreateApiKeyCommandTests(TestCase):
    def test_creates_key(self):
        out = io.StringIO()
        call_command('create_api_key', 'CamerInd', '--rate', '500', stdout=out)
        clear_key = re.search(r'phk_\S+', out.getvalue()).group(0)
        key = PartnerApiKey.from_clear_key(clear_key)
        self.assertEqual((key.name, key.requests_per_hour), ('CamerInd', 500))
