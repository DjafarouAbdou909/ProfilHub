from django.urls import path
from . import views

app_name = 'analytics'

urlpatterns = [
    path('', views.mes_stats, name='mes_stats'),
    path('visiteurs/', views.mes_visiteurs, name='mes_visiteurs'),
    path('visiteur/<str:username>/', views.enregistrer_visiteur, name='enregistrer_visiteur'),
]
