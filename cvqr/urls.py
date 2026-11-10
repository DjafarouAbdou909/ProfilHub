from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.auth import views as auth_views
from django.urls import include, path, re_path

from users.views import ThrottledPasswordResetView

from .spa import spa


urlpatterns = [
    path('app/', spa, name='spa'),
    re_path(r'^app/(?P<path>.+)$', spa, name='spa-route'),
    path('petit@/', admin.site.urls),
    path('auth/', include('users.urls', namespace='users')),
    path('', include('profiles.urls', namespace='profiles')),
    path('dashboard/qrcode/', include('qr.urls', namespace='qr')),
    path('dashboard/stats/', include('analytics.urls', namespace='analytics')),
    path('mypanel/', include('adminpanel.urls', namespace='adminpanel')),
    path('notifications/', include('notifications.urls', namespace='notifications')),
    path('api/', include('api.urls', namespace='api')),

    path('auth/password-reset/', ThrottledPasswordResetView.as_view(
        template_name='users/password_reset.html',
        success_url='/auth/password-reset/done/',
    ), name='password_reset'),

    path('auth/password-reset/done/', auth_views.PasswordResetDoneView.as_view(
        template_name='users/password_reset_done.html'
    ), name='password_reset_done'),

    path('auth/password-reset-confirm/<uidb64>/<token>/', auth_views.PasswordResetConfirmView.as_view(
        template_name='users/password_reset_confirm.html',
        success_url='/auth/password-reset-complete/'
    ), name='password_reset_confirm'),

    path('auth/password-reset-complete/', auth_views.PasswordResetCompleteView.as_view(
        template_name='users/password_reset_complete.html'
    ), name='password_reset_complete'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
