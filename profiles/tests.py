import io
import tempfile
from pathlib import Path
from unittest import mock

from django.conf import settings
from django.contrib.auth.models import User
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.test.client import BOUNDARY, MULTIPART_CONTENT, encode_multipart
from django.urls import reverse
from PIL import Image

from analytics.models import Scan
from notifications.models import Notification
from users.models import EmailVerificationToken
from users.testing import verify

from .forms import ProfileForm
from .views import _vcard_escape


@override_settings(LOCAL_MEDIA=False)
class ModifierProfilTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice', password='pw')
        self.url = reverse('profiles:modifier_profil')

    def test_old_page_redirects_to_app(self):
        self.assertRedirects(self.client.get(self.url), '/app/profil', fetch_redirect_response=False)

    def test_rejects_non_pdf_cv(self):
        fake = SimpleUploadedFile('cv.pdf', b'not a pdf', content_type='application/pdf')
        form = ProfileForm(data={}, files={'cv': fake}, instance=self.user.profile)
        self.assertFalse(form.is_valid())
        self.assertIn('cv', form.errors)

    def test_rejects_oversized_cv(self):
        big = SimpleUploadedFile('cv.pdf', b'%PDF-' + b'0' * (5 * 1024 * 1024), content_type='application/pdf')
        form = ProfileForm(data={}, files={'cv': big}, instance=self.user.profile)
        self.assertFalse(form.is_valid())

    @override_settings(CLOUDINARY_STORAGE={'CLOUD_NAME': 'demo', 'API_KEY': 'k', 'API_SECRET': 's'})
    @mock.patch('profiles.services.cloudinary.uploader.upload')
    def test_uploads_valid_cv_and_keeps_photo(self, upload):
        upload.return_value = {'secure_url': 'https://res.cloudinary.com/demo/raw/upload/cv.pdf'}
        profile = self.user.profile
        profile.photo = 'https://res.cloudinary.com/demo/image/upload/avatar.png'
        profile.save()
        self.client.force_login(self.user)
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        response = self.client.patch(
            reverse('api:app:profile'),
            encode_multipart(BOUNDARY, {'full_name': 'Alice', 'cv': cv}),
            content_type=MULTIPART_CONTENT,
        )
        self.assertEqual(response.status_code, 200)
        profile.refresh_from_db()
        self.assertEqual(profile.cv, 'https://res.cloudinary.com/demo/raw/upload/cv.pdf')
        self.assertEqual(profile.photo, 'https://res.cloudinary.com/demo/image/upload/avatar.png')


class LocalMediaTests(TestCase):
    """Development uploads stored in MEDIA_ROOT instead of Cloudinary."""

    def setUp(self):
        self.media = tempfile.TemporaryDirectory()
        self.addCleanup(self.media.cleanup)
        self.enterContext(override_settings(LOCAL_MEDIA=True, MEDIA_ROOT=self.media.name))
        self.user = User.objects.create_user('alice')
        self.client.force_login(self.user)

    def upload(self, **files):
        return self.client.patch(
            reverse('api:app:profile'), encode_multipart(BOUNDARY, files), content_type=MULTIPART_CONTENT,
        )

    def png(self, color):
        buffer = io.BytesIO()
        Image.new('RGB', (8, 8), color).save(buffer, format='PNG')
        return SimpleUploadedFile('me.png', buffer.getvalue(), content_type='image/png')

    def test_photo_and_cv_are_stored_on_disk(self):
        cv = SimpleUploadedFile('mon cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        self.assertEqual(self.upload(photo=self.png('red'), cv=cv).status_code, 200)
        profile = self.user.profile
        profile.refresh_from_db()
        self.assertRegex(profile.photo, r'^/media/profiles/alice/avatar\.png\?v=\d+$')
        self.assertRegex(profile.cv, r'^/media/profiles/alice/cv\.pdf\?v=\d+$')
        self.assertEqual((Path(self.media.name) / 'profiles/alice/cv.pdf').read_bytes(), b'%PDF-1.4 test')
        response = self.client.get(reverse('profiles:telecharger_cv', args=['alice']))
        self.assertRedirects(response, profile.cv, fetch_redirect_response=False)

    def test_new_photo_replaces_the_previous_file(self):
        self.upload(photo=self.png('red'))
        self.upload(photo=self.png('blue'))
        self.assertEqual(sorted(p.name for p in (Path(self.media.name) / 'profiles/alice').iterdir()), ['avatar.png'])

    def test_public_page_previews_the_local_cv(self):
        self.upload(cv=SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf'))
        self.user.profile.refresh_from_db()
        response = self.client.get(reverse('profiles:page_publique', args=['alice']))
        self.assertEqual(response.context['cv_preview_url'], self.user.profile.cv)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class PagePubliqueTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user('owner', email='owner@example.com')
        EmailVerificationToken.objects.create(user=self.owner, verified=True)
        self.url = reverse('profiles:page_publique', args=['owner'])

    def test_repeat_visits_notify_once(self):
        self.client.get(self.url)
        self.client.get(self.url)
        self.assertEqual(Scan.objects.count(), 1)
        self.assertEqual(Notification.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)

    def test_qr_source_is_recorded(self):
        self.client.get(self.url, {'src': 'qr'})
        self.assertEqual(Scan.objects.get().source, Scan.SOURCE_QR)

    def test_event_label_cannot_carry_a_link(self):
        self.client.get(self.url, {'event': 'Compte suspendu https://evil.example/login'})
        scan = Scan.objects.get()
        self.assertEqual((scan.source, scan.event), (Scan.SOURCE_DIRECT, ''))
        self.assertNotIn('evil.example', mail.outbox[0].body)

    def test_owner_emails_are_capped_per_hour(self):
        for i in range(15):
            self.client.get(self.url, REMOTE_ADDR=f'10.0.0.{i + 1}')
        self.assertEqual(Scan.objects.count(), 15)
        self.assertEqual(len(mail.outbox), 10)

    def test_owner_visit_is_not_tracked(self):
        self.client.force_login(self.owner)
        self.client.get(self.url)
        self.assertFalse(Scan.objects.exists())

    def test_owner_sees_edit_link_and_no_contact_form(self):
        self.client.force_login(self.owner)
        response = self.client.get(self.url)
        self.assertContains(response, 'Modifier mon profil')
        self.assertNotContains(response, 'id="pp-contact"')

    def test_visitor_sees_contact_form_and_share_metadata(self):
        self.owner.profile.bio = 'Ingénieure  data.\nPassionnée.'
        self.owner.profile.linkedin = 'https://www.linkedin.com/in/owner/'
        self.owner.profile.save()
        response = self.client.get(self.url)
        self.assertContains(response, 'id="pp-contact"')
        self.assertContains(response, '<meta property="og:description" content="Ingénieure data. Passionnée."/>', html=False)
        self.assertContains(response, f'<link rel="canonical" href="{settings.SITE_URL}{self.url}"/>', html=False)
        self.assertContains(response, 'linkedin.com/in/owner<')

    def test_phone_number_adds_a_call_button_and_a_vcard_entry(self):
        self.owner.profile.telephone_contact = '+225 07 01 02 03 04'
        self.owner.profile.save()
        response = self.client.get(self.url)
        self.assertContains(response, 'href="tel:+2250701020304"')
        vcard = self.client.get(reverse('profiles:telecharger_vcard', args=['owner'])).content.decode()
        self.assertIn('TEL;TYPE=CELL,VOICE:+2250701020304', vcard)

    def test_contact_offers_web_mail_services(self):
        self.owner.profile.email_contact = 'owner@example.com'
        self.owner.profile.save()
        response = self.client.get(self.url)
        self.assertContains(response, 'href="mailto:owner@example.com" data-open-mail')
        self.assertContains(response, 'https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=owner%40example.com')

    def test_logged_in_visitor_prefill_uses_real_name_only(self):
        visitor = User.objects.create_user('visitor42', email='v@example.com')
        self.client.force_login(visitor)
        self.assertEqual(self.client.get(self.url).context['visitor_prefill'], {'nom': '', 'email': 'v@example.com'})
        visitor.first_name, visitor.last_name = 'Awa', 'Traoré'
        visitor.save()
        self.assertEqual(self.client.get(self.url).context['visitor_prefill']['nom'], 'Awa Traoré')


class VcardTests(TestCase):
    def test_escapes_special_characters(self):
        self.assertEqual(_vcard_escape('Abidjan, CI; a\\b\nc'), r'Abidjan\, CI\; a\\b\nc')

    def test_download(self):
        user = verify(User.objects.create_user('bob'))
        user.profile.localisation = 'Abidjan, CI'
        user.profile.save()
        response = self.client.get(reverse('profiles:telecharger_vcard', args=['bob']))
        self.assertEqual(response.status_code, 200)
        self.assertIn('ADR:;;Abidjan\\, CI;;;;', response.content.decode())


class ProfileCreationTests(TestCase):
    def test_account_email_is_not_published_by_default(self):
        user = User.objects.create_user('dave', email='dave@example.com')
        self.assertEqual(user.profile.email_contact, '')
        response = self.client.get(reverse('profiles:telecharger_vcard', args=['dave']))
        self.assertNotIn('dave@example.com', response.content.decode())


class CompletionTests(TestCase):
    def test_completion_percent(self):
        profile = User.objects.create_user('carol').profile
        profile.email_contact = ''
        self.assertEqual(profile.completion_percent(), 0)
        profile.bio = 'Bio'
        profile.linkedin = 'https://linkedin.com/in/carol'
        self.assertEqual(profile.completion_percent(), 40)


class InactiveUserTests(TestCase):
    def test_deactivated_profile_is_not_public(self):
        user = User.objects.create_user('eve', is_active=False)
        for name in ('page_publique', 'telecharger_cv', 'telecharger_vcard'):
            self.assertEqual(self.client.get(reverse(f'profiles:{name}', args=[user.username])).status_code, 404)
        url = reverse('analytics:enregistrer_visiteur', args=[user.username])
        self.assertEqual(self.client.post(url, '{}', content_type='application/json').status_code, 404)


class PhotoUploadTests(TestCase):
    def make_jpeg_with_gps(self):
        from PIL import Image
        img = Image.new('RGB', (40, 30), 'red')
        exif = Image.Exif()
        exif[0x8825] = {2: (5.0, 20.0, 0.0)}  # GPSInfo: latitude
        exif[0x010F] = 'CameraMaker'
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG', exif=exif)
        return SimpleUploadedFile('me.jpg', buffer.getvalue(), content_type='image/jpeg')

    def test_photo_metadata_is_stripped(self):
        from PIL import Image
        profile = User.objects.create_user('frank').profile
        form = ProfileForm(data={}, files={'photo': self.make_jpeg_with_gps()}, instance=profile)
        self.assertTrue(form.is_valid(), form.errors)
        cleaned = form.cleaned_data['photo']
        cleaned.seek(0)
        with Image.open(cleaned) as img:
            self.assertEqual(dict(img.getexif()), {})
            self.assertEqual(img.size, (40, 30))

    def test_oversized_request_is_rejected_early(self):
        user = User.objects.create_user('gina')
        self.client.force_login(user)
        response = self.client.patch(
            reverse('api:app:profile'), encode_multipart(BOUNDARY, {'full_name': 'x'}),
            content_type=MULTIPART_CONTENT, CONTENT_LENGTH=str(20 * 1024 * 1024),
        )
        self.assertEqual(response.status_code, 413)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class UnverifiedAccountTests(TestCase):
    """An unverified account keeps a private profile until the email is confirmed."""

    def setUp(self):
        self.user = User.objects.create_user('nina', email='nina@example.com')
        self.page = reverse('profiles:page_publique', args=['nina'])

    def test_visitors_see_an_inactive_page_and_no_visit_is_recorded(self):
        response = self.client.get(self.page)
        self.assertEqual(response.status_code, 404)
        self.assertContains(response, "pas encore activé", status_code=404)
        self.assertFalse(Scan.objects.exists())
        for name in ('telecharger_cv', 'telecharger_vcard'):
            self.assertEqual(self.client.get(reverse(f'profiles:{name}', args=['nina'])).status_code, 404)

    def test_owner_gets_a_private_preview(self):
        self.client.force_login(self.user)
        response = self.client.get(self.page)
        self.assertContains(response, 'Aperçu privé')
        self.assertNotContains(response, 'Compte vérifié')
        self.assertEqual(self.client.get(reverse('profiles:telecharger_vcard', args=['nina'])).status_code, 200)

    def test_qr_code_is_locked(self):
        self.client.force_login(self.user)
        for name in ('image', 'dl_png', 'dl_svg'):
            self.assertEqual(self.client.get(reverse(f'qr:{name}')).status_code, 403)

    def test_verification_publishes_the_profile_with_a_badge(self):
        verify(self.user)
        response = self.client.get(self.page)
        self.assertContains(response, 'Compte vérifié')
        self.client.force_login(self.user)
        self.assertEqual(self.client.get(reverse('qr:dl_png')).status_code, 200)
