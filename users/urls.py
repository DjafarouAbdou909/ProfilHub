from django.urls import path
from django.views.generic import RedirectView
from . import views

app_name = 'users'

urlpatterns = [
    path('inscription/', views.inscription, name='inscription'),
    path('login/', views.connexion, name='connexion'),
    path('logout/', views.deconnexion, name='deconnexion'),
    path('verifier/<uuid:token>/', views.verifier_email, name='verifier_email'),
    path('supprimer-compte/', RedirectView.as_view(url='/app/compte'), name='supprimer_compte'),
]
