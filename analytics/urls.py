from django.urls import path
from django.views.generic import RedirectView
from . import views

app_name = 'analytics'

urlpatterns = [
    path('', RedirectView.as_view(url='/app/statistiques'), name='mes_stats'),
    path('visiteurs/', RedirectView.as_view(url='/app/visiteurs'), name='mes_visiteurs'),
    path('visiteur/<str:username>/', views.enregistrer_visiteur, name='enregistrer_visiteur'),
]
