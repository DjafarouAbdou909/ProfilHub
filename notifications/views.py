from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from .models import Notification
from .utils import marquer_tout_lu

NOTIFICATIONS_PAGE_SIZE = 100


@login_required
def mes_notifications(request):
    # Evaluate before marking as read so unread items are still highlighted.
    notifications = list(Notification.objects.filter(user=request.user)[:NOTIFICATIONS_PAGE_SIZE])
    marquer_tout_lu(request.user)
    return render(request, 'notifications/mes_notifications.html', {
        'notifications': notifications,
    })


@login_required
@require_POST
def marquer_lu(request):
    marquer_tout_lu(request.user)
    referer = request.META.get('HTTP_REFERER')
    if url_has_allowed_host_and_scheme(referer, allowed_hosts={request.get_host()}):
        return redirect(referer)
    return redirect('notifications:mes_notifications')


@login_required
def count_non_lues(request):
    count = Notification.objects.filter(user=request.user, lu=False).count()
    return JsonResponse({'count': count})
