from django.urls import path
from django.views.generic import RedirectView
from . import views

app_name = 'profiles'

urlpatterns = [
    path('', views.accueil, name='accueil'),
    path('dashboard/', RedirectView.as_view(url='/app/'), name='dashboard'),
    path('dashboard/modifier/', RedirectView.as_view(url='/app/profil'), name='modifier_profil'),
    path('u/<str:username>/', views.page_publique, name='page_publique'),
    path('u/<str:username>/cv/', views.telecharger_cv, name='telecharger_cv'),
    path('u/<str:username>/vcard/', views.telecharger_vcard, name='telecharger_vcard'),
]
