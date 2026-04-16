from django.shortcuts import render
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count
from profiles.models import Profile
from analytics.models import Scan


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
    visites_aujourd_hui = Scan.objects.filter(created_at__date=now.date()).count()

    # Derniers inscrits
    derniers_inscrits = User.objects.order_by('-date_joined')[:8]

    # Utilisateurs les plus visités
    top_profils = User.objects.annotate(
        nb_scans=Count('scans')
    ).order_by('-nb_scans')[:5]

    # Inscriptions par jour sur 14 jours
    inscriptions_par_jour = []
    for i in range(13, -1, -1):
        jour = (now - timedelta(days=i)).date()
        count = User.objects.filter(date_joined__date=jour).count()
        inscriptions_par_jour.append({
            'date': jour.strftime('%d/%m'),
            'count': count,
        })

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
