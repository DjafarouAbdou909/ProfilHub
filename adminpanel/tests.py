from django.test import TestCase


class AdminPanelRouteTests(TestCase):
    def test_panel_routes_serve_the_app(self):
        # Access control is enforced by the superuser-only admin API.
        for url in ('/mypanel/', '/mypanel/user/1/'):
            self.assertContains(self.client.get(url), 'id="root"')
