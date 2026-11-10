from django.contrib.auth.decorators import login_required
from django.http import JsonResponse

from .models import Notification


@login_required
def count_non_lues(request):
    count = Notification.objects.filter(user=request.user, lu=False).count()
    return JsonResponse({'count': count})
