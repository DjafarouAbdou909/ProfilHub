from django.shortcuts import get_object_or_404, render
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count
from profiles.models import Profile
from analytics.models import Scan
from analytics.utils import daily_counts


def is_superuser(user):
    return user.is_superuser

@login_required
@user_passes_test(is_superuser)
def tableau_de_bord(request):
    now = timezone.now()
    debut_mois = now - timedelta(days=30)
    debut_semaine = now - timedelta(days=7)

    # Utilisateurs
    total_users = User.objects.count()
    nouveaux_semaine = User.objects.filter(date_joined__gte=debut_semaine).count()
    nouveaux_mois = User.objects.filter(date_joined__gte=debut_mois).count()
    users_avec_cv = Profile.objects.exclude(cv='').exclude(cv=None).count()

    # Visites
    total_visites = Scan.objects.count()
    visites_semaine = Scan.objects.filter(created_at__gte=debut_semaine).count()
    visites_aujourd_hui = Scan.objects.filter(created_at__date=timezone.localdate()).count()

    # Derniers inscrits
    derniers_inscrits = User.objects.select_related('profile').order_by('-date_joined')[:8]

    # Utilisateurs les plus visités
    top_profils = User.objects.annotate(
        nb_scans=Count('scans')
    ).order_by('-nb_scans')[:5]

    inscriptions_par_jour = daily_counts(User.objects.all(), 'date_joined', 14)

    return render(request, 'adminpanel/tableau_de_bord.html', {
        'total_users': total_users,
        'nouveaux_semaine': nouveaux_semaine,
        'nouveaux_mois': nouveaux_mois,
        'users_avec_cv': users_avec_cv,
        'total_visites': total_visites,
        'visites_semaine': visites_semaine,
        'visites_aujourd_hui': visites_aujourd_hui,
        'derniers_inscrits': derniers_inscrits,
        'top_profils': top_profils,
        'inscriptions_par_jour': inscriptions_par_jour,
    })


@login_required
@user_passes_test(is_superuser)
def detail_user(request, user_id):
    user_profil = get_object_or_404(User.objects.select_related('profile'), pk=user_id)
    profile = getattr(user_profil, 'profile', None)
    return render(request, 'adminpanel/detail_user.html', {
        'user_profil': user_profil,
        'profile': profile,
    })
