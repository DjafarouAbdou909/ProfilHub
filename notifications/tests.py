from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from .models import Notification


class NotificationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice')
        self.client.force_login(self.user)

    def test_unread_count(self):
        Notification.objects.create(user=self.user, message='Hello')
        Notification.objects.create(user=self.user, message='Read', lu=True)
        self.assertEqual(self.client.get(reverse('notifications:count')).json(), {'count': 1})

    def test_old_page_redirects_to_app(self):
        self.assertRedirects(self.client.get('/notifications/'), '/app/notifications', fetch_redirect_response=False)
