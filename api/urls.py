from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerSplitView

from . import views

app_name = 'api'

v1_patterns = ([
    path('profiles/<str:username>/', views.PublicProfileView.as_view(), name='profile'),
    path('profiles/<str:username>/qr.png', views.QRCodePngView.as_view(), name='profile-qr-png'),
    path('profiles/<str:username>/qr.svg', views.QRCodeSvgView.as_view(), name='profile-qr-svg'),
], 'v1')

urlpatterns = [
    path('v1/', include(v1_patterns)),
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    path('docs/', SpectacularSwaggerSplitView.as_view(url_name='api:schema'), name='docs'),
]
