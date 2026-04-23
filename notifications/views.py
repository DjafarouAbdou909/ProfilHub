from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from .models import Notification
from .utils import marquer_tout_lu


@login_required
def mes_notifications(request):
    notifications = Notification.objects.filter(user=request.user)
    marquer_tout_lu(request.user)
    return render(request, 'notifications/mes_notifications.html', {
        'notifications': notifications,
    })


@login_required
def marquer_lu(request):
    if request.method == 'POST':
        marquer_tout_lu(request.user)
    return redirect(request.META.get('HTTP_REFERER', 'profiles:dashboard'))


@login_required
def count_non_lues(request):
    """API JSON pour le badge de notifications."""
    count = Notification.objects.filter(user=request.user, lu=False).count()
    return JsonResponse({'count': count})
