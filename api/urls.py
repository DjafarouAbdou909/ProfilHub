from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerSplitView

from . import app_views, views

app_name = 'api'

v1_patterns = ([
    path('profiles/<str:username>/', views.PublicProfileView.as_view(), name='profile'),
    path('profiles/<str:username>/qr.png', views.QRCodePngView.as_view(), name='profile-qr-png'),
    path('profiles/<str:username>/qr.svg', views.QRCodeSvgView.as_view(), name='profile-qr-svg'),
], 'v1')

app_patterns = ([
    path('me/', app_views.MeView.as_view(), name='me'),
    path('profile/', app_views.ProfileView.as_view(), name='profile'),
    path('stats/', app_views.StatsView.as_view(), name='stats'),
    path('visitors/', app_views.VisitorsView.as_view(), name='visitors'),
    path('notifications/', app_views.NotificationsView.as_view(), name='notifications'),
    path('notifications/read/', app_views.NotificationsReadView.as_view(), name='notifications-read'),
    path('account/resend-verification/', app_views.ResendVerificationView.as_view(), name='resend-verification'),
    path('account/delete/', app_views.DeleteAccountView.as_view(), name='delete-account'),
], 'app')

urlpatterns = [
    path('v1/', include(v1_patterns)),
    path('app/', include(app_patterns)),
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    path('docs/', SpectacularSwaggerSplitView.as_view(url_name='api:schema'), name='docs'),
]
