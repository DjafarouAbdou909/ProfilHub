from unittest import mock

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.test.client import BOUNDARY, MULTIPART_CONTENT, encode_multipart
from django.urls import reverse

from analytics.models import Scan, Visiteur
from notifications.models import Notification
from users.models import EmailVerificationToken


@override_settings(LOCAL_MEDIA=False)
class AppApiTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice', email='alice@example.com', password='s3cret-pass')
        self.client.force_login(self.user)

    def url(self, name):
        return reverse(f'api:app:{name}')

    def test_requires_login(self):
        self.client.logout()
        for name in ('me', 'profile', 'stats', 'visitors', 'notifications'):
            self.assertEqual(self.client.get(self.url(name)).status_code, 403, name)

    def test_writes_require_csrf(self):
        client = self.client_class(enforce_csrf_checks=True)
        client.force_login(self.user)
        response = client.patch(self.url('profile'), {'poste': 'CTO'}, content_type='application/json')
        self.assertEqual(response.status_code, 403)

    def test_me_sets_csrf_cookie(self):
        response = self.client.get(self.url('me'))
        data = response.json()
        self.assertEqual(data['username'], 'alice')
        self.assertFalse(data['email_verified'])
        self.assertIn('csrftoken', response.cookies)
        self.assertEqual(data['urls']['qr_image'], reverse('qr:image'))

    def test_patch_profile_partial_update_and_validation(self):
        self.user.profile.full_name = 'Alice'
        self.user.profile.save()
        response = self.client.patch(self.url('profile'), {'poste': 'CTO'}, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual((response.json()['poste'], response.json()['full_name']), ('CTO', 'Alice'))

        response = self.client.patch(self.url('profile'), {'linkedin': 'javascript:alert(1)'},
                                     content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('linkedin', response.json()['errors'])

    def test_phone_is_validated_and_normalized(self):
        response = self.client.patch(self.url('profile'), {'telephone_contact': '+225  07 01 02 03 04 '},
                                     content_type='application/json')
        self.assertEqual(response.json()['telephone_contact'], '+225 07 01 02 03 04')
        response = self.client.patch(self.url('profile'), {'telephone_contact': 'appelle-moi'},
                                     content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('telephone_contact', response.json()['errors'])

    @override_settings(CLOUDINARY_STORAGE={'CLOUD_NAME': 'demo', 'API_KEY': 'k', 'API_SECRET': 's'})
    @mock.patch('profiles.services.cloudinary.uploader.upload')
    def test_upload_cv_multipart(self, upload):
        upload.return_value = {'secure_url': 'https://res.cloudinary.com/demo/raw/upload/cv.pdf'}
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        response = self.client.patch(
            self.url('profile'), encode_multipart(BOUNDARY, {'cv': cv}), content_type=MULTIPART_CONTENT,
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.assertTrue(response.json()['has_cv'])

    def upload_cv(self):
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        return self.client.patch(
            self.url('profile'), encode_multipart(BOUNDARY, {'poste': 'CTO', 'cv': cv}), content_type=MULTIPART_CONTENT,
        )

    @override_settings(CLOUDINARY_STORAGE={'CLOUD_NAME': '', 'API_KEY': '', 'API_SECRET': ''})
    def test_upload_without_cloudinary_keys_explains_the_problem(self):
        response = self.upload_cv()
        self.assertEqual(response.status_code, 502)
        self.assertIn('Cloudinary', response.json()['detail'])
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.poste, '')

    @override_settings(CLOUDINARY_STORAGE={'CLOUD_NAME': 'demo', 'API_KEY': 'k', 'API_SECRET': 's'})
    @mock.patch('profiles.services.cloudinary.uploader.upload', side_effect=ConnectionError('network down'))
    def test_upload_network_error_is_not_a_500(self, upload):
        response = self.upload_cv()
        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json()['detail'], "L'envoi du fichier a échoué. Veuillez réessayer.")

    def test_stats_visitors_notifications(self):
        Scan.objects.create(user=self.user, source=Scan.SOURCE_QR)
        Visiteur.objects.create(user=self.user, nom='Jean', telephone='+225 07')
        Notification.objects.create(user=self.user, message='Hello')
        self.assertEqual(self.client.get(self.url('stats')).json()['par_source']['qr'], 1)
        visitors = self.client.get(self.url('visitors')).json()
        self.assertEqual((visitors['counts']['total'], visitors['results'][0]['telephone_wa']), (1, '22507'))
        self.assertFalse(self.client.get(self.url('notifications')).json()['results'][0]['lu'])
        self.assertEqual(self.client.post(self.url('notifications-read')).status_code, 204)
        self.assertTrue(self.client.get(self.url('notifications')).json()['results'][0]['lu'])

    def test_other_users_data_is_never_returned(self):
        other = User.objects.create_user('bob')
        Visiteur.objects.create(user=other, nom='Secret', telephone='0700')
        Notification.objects.create(user=other, message='Secret')
        self.assertNotIn('Secret', self.client.get(self.url('visitors')).content.decode())
        self.assertNotIn('Secret', self.client.get(self.url('notifications')).content.decode())

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
    def test_resend_verification(self):
        self.assertEqual(self.client.post(self.url('resend-verification')).status_code, 200)
        self.assertEqual(self.client.post(self.url('resend-verification')).status_code, 429)

    @mock.patch('users.services.cloudinary.uploader.destroy')
    def test_delete_account(self, destroy):
        response = self.client.post(self.url('delete-account'), {'password': 'wrong'}, content_type='application/json')
        self.assertEqual(response.status_code, 400)
        response = self.client.post(self.url('delete-account'), {'password': 's3cret-pass'},
                                    content_type='application/json')
        self.assertEqual(response.status_code, 204)
        self.assertFalse(User.objects.filter(username='alice').exists())
        self.assertFalse(EmailVerificationToken.objects.exists())

    def test_internal_api_is_not_in_public_schema(self):
        self.assertNotIn('/api/app/', self.client.get(reverse('api:schema')).content.decode())


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class ChangePasswordTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('paula', 'paula@example.com', 'Old-pass-123')
        self.client.force_login(self.user)
        self.url = reverse('api:app:change-password')

    def post(self, old, new1, new2=None):
        return self.client.post(self.url, {
            'old_password': old, 'new_password1': new1, 'new_password2': new1 if new2 is None else new2,
        }, content_type='application/json')

    def test_changes_password_keeps_session_and_notifies(self):
        from django.core import mail

        self.assertEqual(self.post('Old-pass-123', 'N3w-pass-456').status_code, 204)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('N3w-pass-456'))
        self.assertEqual(self.client.get(reverse('api:app:session')).json()['user']['username'], 'paula')
        self.assertEqual(mail.outbox[0].subject, 'Votre mot de passe a été modifié')

    def test_reports_field_errors(self):
        response = self.post('wrong', 'N3w-pass-456')
        self.assertEqual(response.status_code, 400)
        self.assertIn('old_password', response.json()['errors'])
        response = self.post('Old-pass-123', 'N3w-pass-456', 'other-pass-789')
        self.assertIn('new_password2', response.json()['errors'])
        response = self.post('Old-pass-123', '123')
        self.assertIn('new_password2', response.json()['errors'])

    def test_wrong_current_password_is_throttled(self):
        for _ in range(5):
            self.post('wrong', 'N3w-pass-456')
        self.assertEqual(self.post('Old-pass-123', 'N3w-pass-456').status_code, 429)


class DeleteUploadedFilesTests(TestCase):
    def test_local_folder_is_removed_but_never_outside_profiles(self):
        import tempfile
        from pathlib import Path

        from users.services import _delete_uploaded_files

        with tempfile.TemporaryDirectory() as media, override_settings(LOCAL_MEDIA=True, MEDIA_ROOT=Path(media)):
            (Path(media) / 'profiles/alice').mkdir(parents=True)
            (Path(media) / 'profiles/alice/cv.pdf').write_bytes(b'%PDF')
            (Path(media) / 'qrcodes').mkdir()
            _delete_uploaded_files('alice')
            _delete_uploaded_files('..')
            self.assertFalse((Path(media) / 'profiles/alice').exists())
            self.assertTrue((Path(media) / 'qrcodes').exists())
            self.assertTrue((Path(media) / 'profiles').exists())
