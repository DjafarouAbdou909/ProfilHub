from django.urls import path
from . import views

app_name = 'users'

urlpatterns = [
    path('inscription/', views.inscription, name='inscription'),
    path('login/', views.connexion, name='connexion'),
    path('logout/', views.deconnexion, name='deconnexion'),
    path('verifier/<uuid:token>/', views.verifier_email, name='verifier_email'),
    path('renvoyer-verification/', views.renvoyer_verification, name='renvoyer_verification'),
    path('supprimer-compte/', views.supprimer_compte, name='supprimer_compte'),
]
