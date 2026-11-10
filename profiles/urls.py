from django.urls import path
from . import views

app_name = 'profiles'

urlpatterns = [
    path('', views.accueil, name='accueil'),
    path('dashboard/', views.dashboard, name='dashboard'),
    path('dashboard/modifier/', views.modifier_profil, name='modifier_profil'),
    path('u/<str:username>/', views.page_publique, name='page_publique'),
    path('u/<str:username>/cv/', views.telecharger_cv, name='telecharger_cv'),
    path('u/<str:username>/vcard/', views.telecharger_vcard, name='telecharger_vcard'),
]
