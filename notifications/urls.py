from django.urls import path
from . import views

app_name = 'notifications'

urlpatterns = [
    path('', views.mes_notifications, name='mes_notifications'),
    path('marquer-lu/', views.marquer_lu, name='marquer_lu'),
    path('count/', views.count_non_lues, name='count'),
]
