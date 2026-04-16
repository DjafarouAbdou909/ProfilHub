from django.urls import path
from . import views

app_name = 'adminpanel'

urlpatterns = [
    path('', views.tableau_de_bord, name='tableau_de_bord'),
    #path('user/<int:user_id>/', views.detail_user, name='detail_user'),
]
