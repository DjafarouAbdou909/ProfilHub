from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerSplitView

from . import admin_views, app_views, auth_views, views

app_name = 'api'

v1_patterns = ([
    path('profiles/<str:username>/', views.PublicProfileView.as_view(), name='profile'),
    path('profiles/<str:username>/qr.png', views.QRCodePngView.as_view(), name='profile-qr-png'),
    path('profiles/<str:username>/qr.svg', views.QRCodeSvgView.as_view(), name='profile-qr-svg'),
], 'v1')

app_patterns = ([
    path('session/', auth_views.SessionView.as_view(), name='session'),
    path('auth/login/', auth_views.LoginView.as_view(), name='login'),
    path('auth/logout/', auth_views.LogoutView.as_view(), name='logout'),
    path('auth/signup/', auth_views.SignupView.as_view(), name='signup'),
    path('auth/password-reset/', auth_views.PasswordResetView.as_view(), name='password-reset'),
    path('auth/password-reset/validate/', auth_views.PasswordResetValidateView.as_view(),
         name='password-reset-validate'),
    path('auth/password-reset/confirm/', auth_views.PasswordResetConfirmView.as_view(),
         name='password-reset-confirm'),
    path('admin/overview/', admin_views.AdminOverviewView.as_view(), name='admin-overview'),
    path('admin/users/<int:user_id>/', admin_views.AdminUserView.as_view(), name='admin-user'),
    path('me/', app_views.MeView.as_view(), name='me'),
    path('profile/', app_views.ProfileView.as_view(), name='profile'),
    path('stats/', app_views.StatsView.as_view(), name='stats'),
    path('visitors/', app_views.VisitorsView.as_view(), name='visitors'),
    path('notifications/', app_views.NotificationsView.as_view(), name='notifications'),
    path('notifications/read/', app_views.NotificationsReadView.as_view(), name='notifications-read'),
    path('account/resend-verification/', app_views.ResendVerificationView.as_view(), name='resend-verification'),
    path('account/password/', app_views.ChangePasswordView.as_view(), name='change-password'),
    path('account/deactivate/', app_views.DeactivateAccountView.as_view(), name='deactivate-account'),
], 'app')

urlpatterns = [
    path('v1/', include(v1_patterns)),
    path('app/', include(app_patterns)),
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    path('docs/', SpectacularSwaggerSplitView.as_view(url_name='api:schema'), name='docs'),
]
