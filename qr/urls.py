from django.urls import path
from django.views.generic import RedirectView
from . import views

app_name = 'qr'

urlpatterns = [
    path('', RedirectView.as_view(url='/app/qrcode'), name='mon_qrcode'),
    path('image.png', views.image_qr, name='image'),
    path('telecharger/png/', views.telecharger_qr_png, name='dl_png'),
    path('telecharger/svg/', views.telecharger_qr_svg, name='dl_svg'),
]
