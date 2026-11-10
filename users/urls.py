from django.urls import path
from django.views.generic import RedirectView
from cvqr.spa import spa

from . import views

app_name = 'users'

urlpatterns = [
    path('inscription/', spa, name='inscription'),
    path('login/', spa, name='connexion'),
    path('logout/', views.deconnexion, name='deconnexion'),
    path('verifier/<uuid:token>/', views.verifier_email, name='verifier_email'),
    path('supprimer-compte/', RedirectView.as_view(url='/app/compte'), name='supprimer_compte'),
]
