from django.urls import path

from cvqr.spa import spa

app_name = 'adminpanel'

urlpatterns = [
    path('', spa, name='tableau_de_bord'),
    path('user/<int:user_id>/', spa, name='detail_user'),
]
