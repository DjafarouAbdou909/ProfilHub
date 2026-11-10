from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse


class AdminPanelTests(TestCase):
    def test_dashboard_and_detail_render_for_superuser(self):
        admin = User.objects.create_superuser('root', 'root@example.com', 'pw')
        self.client.force_login(admin)
        self.assertEqual(self.client.get(reverse('adminpanel:tableau_de_bord')).status_code, 200)
        detail = reverse('adminpanel:detail_user', args=[admin.pk])
        self.assertEqual(self.client.get(detail).status_code, 200)

    def test_regular_user_is_denied(self):
        self.client.force_login(User.objects.create_user('alice'))
        self.assertEqual(self.client.get(reverse('adminpanel:tableau_de_bord')).status_code, 302)
