from django.urls import path
from django.views.generic import RedirectView
from . import views

app_name = 'notifications'

urlpatterns = [
    path('', RedirectView.as_view(url='/app/notifications'), name='mes_notifications'),
    path('count/', views.count_non_lues, name='count'),
]
