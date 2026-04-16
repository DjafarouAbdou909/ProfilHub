from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from .utils import get_stats


@login_required
def mes_stats(request):
    """Page de statistiques détaillées."""
    stats = get_stats(request.user)
    return render(request, 'analytics/mes_stats.html', {'stats': stats})
