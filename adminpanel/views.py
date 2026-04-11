from django.shortcuts import render
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from profiles.models import Profile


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

    # Derniers inscrits
    derniers_inscrits = User.objects.order_by('-date_joined')[:8]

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
        'derniers_inscrits': derniers_inscrits,
        'inscriptions_par_jour': inscriptions_par_jour,
    })

@login_required
@user_passes_test(is_superuser)
def detail_user(request, user_id):
    from django.shortcuts import get_object_or_404
    user = get_object_or_404(User, id=user_id)
    profile = Profile.objects.filter(user=user).first()
    return render(request, 'adminpanel/detail_user.html', {
        'user_profil': user,
        'profile': profile,
    })