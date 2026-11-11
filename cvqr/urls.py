from django.conf import settings
from django.contrib import admin
from django.templatetags.static import static as static_url
from django.urls import include, path, re_path
from django.views.generic import RedirectView

from .media import local_media
from .spa import spa


urlpatterns = [
    path('favicon.ico', RedirectView.as_view(url=static_url('app/favicon.svg'), permanent=True)),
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

    path('auth/password-reset/', spa, name='password_reset'),
    path('auth/password-reset/done/', spa, name='password_reset_done'),
    path('auth/password-reset-confirm/<uidb64>/<token>/', spa, name='password_reset_confirm'),
    path('auth/password-reset-complete/', spa, name='password_reset_complete'),
]

if settings.DEBUG:
    urlpatterns.append(re_path(r'^media/(?P<path>.+)$', local_media))
