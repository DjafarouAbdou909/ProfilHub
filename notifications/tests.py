from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from .models import Notification


class NotificationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice')
        self.client.force_login(self.user)

    def test_unread_items_are_highlighted_then_marked_read(self):
        Notification.objects.create(user=self.user, message='Hello')
        response = self.client.get(reverse('notifications:mes_notifications'))
        self.assertContains(response, 'non-lue')
        self.assertFalse(Notification.objects.filter(lu=False).exists())

    def test_marquer_lu_ignores_external_referer(self):
        response = self.client.post(reverse('notifications:marquer_lu'), HTTP_REFERER='https://evil.example/')
        self.assertEqual(response['Location'], reverse('notifications:mes_notifications'))
