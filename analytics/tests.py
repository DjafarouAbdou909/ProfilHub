import json

from django.contrib.auth.models import User
from django.core import mail
from django.test import RequestFactory, TestCase, override_settings
from django.urls import reverse

from users.models import EmailVerificationToken

from .models import Scan, Visiteur
from .utils import get_client_ip, get_stats


@override_settings(CLIENT_IP_HEADER='CF-Connecting-IP')
class ClientIpTests(TestCase):
    @override_settings(CLIENT_IP_HEADER='')
    def test_default_ignores_proxy_headers(self):
        request = RequestFactory().get('/', HTTP_CF_CONNECTING_IP='1.2.3.4', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '10.0.0.1')

    def test_ignores_spoofable_forwarded_for(self):
        request = RequestFactory().get('/', HTTP_X_FORWARDED_FOR='1.2.3.4', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '10.0.0.1')

    def test_uses_trusted_proxy_header(self):
        request = RequestFactory().get('/', HTTP_CF_CONNECTING_IP='203.0.113.7', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '203.0.113.7')

    def test_invalid_header_falls_back_to_remote_addr(self):
        request = RequestFactory().get('/', HTTP_CF_CONNECTING_IP='not-an-ip', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '10.0.0.1')


class StatsTests(TestCase):
    def test_counts_by_source_and_day(self):
        user = User.objects.create_user('alice')
        Scan.objects.create(user=user, source=Scan.SOURCE_QR)
        Scan.objects.create(user=user, source=Scan.SOURCE_DIRECT)
        stats = get_stats(user)
        self.assertEqual(stats['total'], 2)
        self.assertEqual(stats['aujourd_hui'], 2)
        self.assertEqual(stats['par_source'], {'qr': 1, 'direct': 1, 'event': 0})
        self.assertEqual(len(stats['scans_par_jour']), 30)
        self.assertEqual(stats['scans_par_jour'][-1]['count'], 2)
        self.assertEqual(len(stats['qr_par_jour']), 30)
        self.assertEqual(stats['qr_par_jour'][-1]['count'], 1)
        self.assertEqual([d['count'] for d in stats['event_par_jour']], [0] * 30)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class VisiteurEndpointTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user('owner', email='owner@example.com')
        EmailVerificationToken.objects.create(user=self.owner, verified=True)
        self.url = reverse('analytics:enregistrer_visiteur', args=['owner'])

    def post(self, payload, **kwargs):
        return self.client.post(self.url, json.dumps(payload), content_type='application/json', **kwargs)

    def test_valid_submission_is_saved_and_owner_notified(self):
        response = self.post({'nom': "Jean-Marc N'Guessan", 'telephone': '+225 07 00 00 00'})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Visiteur.objects.get().telephone_wa, '22507000000')
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('/app/visiteurs', mail.outbox[0].body)

    def test_invalid_payloads_are_rejected(self):
        self.assertEqual(self.post({'nom': 'x' * 200, 'telephone': 'abc'}).status_code, 400)
        self.assertEqual(self.post(['not', 'a', 'dict']).status_code, 400)
        response = self.client.post(self.url, 'not json', content_type='application/json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Visiteur.objects.exists())

    def test_phone_is_optional_when_an_email_is_given(self):
        self.assertEqual(self.post({'nom': 'Awa', 'email': 'awa@example.com'}).status_code, 200)
        self.assertEqual(Visiteur.objects.get().telephone, '')
        response = self.post({'nom': 'Awa'})
        self.assertEqual(response.status_code, 400)
        self.assertIn('telephone', response.json()['errors'])

    def test_name_cannot_carry_a_link(self):
        response = self.post({'nom': 'Support https://evil.example/x', 'telephone': '0700000000'})
        self.assertEqual(response.status_code, 400)
        self.assertIn('nom', response.json()['errors'])

    def test_unverified_owner_cannot_be_contacted(self):
        self.owner.email_token.verified = False
        self.owner.email_token.save()
        self.assertEqual(self.post({'nom': 'Jean', 'telephone': '0700000000'}).status_code, 404)
        self.assertFalse(Visiteur.objects.exists())
        self.assertEqual(len(mail.outbox), 0)

    def test_unknown_profile_returns_404(self):
        url = reverse('analytics:enregistrer_visiteur', args=['nobody'])
        response = self.client.post(url, '{}', content_type='application/json')
        self.assertEqual(response.status_code, 404)

    def test_requires_csrf_token(self):
        self.client = self.client_class(enforce_csrf_checks=True)
        self.assertEqual(self.post({'nom': 'Jean', 'telephone': '0700000000'}).status_code, 403)

    def test_rate_limited(self):
        payload = {'nom': 'Jean', 'telephone': '0700000000'}
        statuses = [self.post(payload).status_code for _ in range(7)]
        self.assertEqual(statuses, [200] * 5 + [429] * 2)
