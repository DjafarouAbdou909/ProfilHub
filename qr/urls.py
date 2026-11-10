from django.urls import path
from . import views

app_name = 'qr'

urlpatterns = [
    path('', views.mon_qrcode, name='mon_qrcode'),
    path('regenerer/', views.regenerer_qrcode, name='regenerer'),
    path('image.png', views.image_qr, name='image'),
    path('telecharger/png/', views.telecharger_qr_png, name='dl_png'),
    path('telecharger/svg/', views.telecharger_qr_svg, name='dl_svg'),
]
