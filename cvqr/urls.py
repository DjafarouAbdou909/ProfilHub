from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import RedirectView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('auth/', include('users.urls', namespace='users')),
    path('', include('profiles.urls', namespace='profiles')),
    path('dashboard/qrcode/', include('qr.urls', namespace='qr')),
    path('mypanel/', include('adminpanel.urls', namespace='adminpanel')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
