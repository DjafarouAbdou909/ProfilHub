from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import User
from .utils import get_stats
from .models import Scan, Visiteur
import json


@login_required
def mes_stats(request):
    stats = get_stats(request.user)
    return render(request, 'analytics/mes_stats.html', {'stats': stats})


@login_required
def mes_visiteurs(request):
    visiteurs = Visiteur.objects.filter(user=request.user)
    return render(request, 'analytics/mes_visiteurs.html', {
        'visiteurs': visiteurs,
        'total': visiteurs.count(),
    })


@require_POST
@csrf_exempt
def enregistrer_visiteur(request, username):
    try:
        user = User.objects.get(username=username)
        data = json.loads(request.body)
        nom = data.get('nom', '').strip()
        telephone = data.get('telephone', '').strip()
        email = data.get('email', '').strip()
        message = data.get('message', '').strip()

        if nom and telephone:
            Visiteur.objects.create(
                user=user,
                nom=nom,
                telephone=telephone,
                email=email or None,
                message=message or '',
            )
            # Notification au propriétaire
            try:
                from notifications.utils import creer_notification
                from notifications.models import Notification
                msg = f"{nom} ({telephone}) a consulte votre profil."
                if email:
                    msg += f" Email : {email}"
                creer_notification(user, Notification.TYPE_SCAN, msg)

                # Email au propriétaire
                from django.core.mail import send_mail
                from django.conf import settings
                if user.email and getattr(settings, 'EMAIL_HOST_USER', None):
                    send_mail(
                        subject='ProfilHub - Nouveau visiteur identifie',
                        message=f"Bonjour {user.username},\n\n{nom} a consulte votre profil.\n\nTelephone : {telephone}\nEmail : {email or 'Non fourni'}\n\nVoir vos visiteurs :\nhttps://cvqrcodec1.pythonanywhere.com/dashboard/visiteurs/\n\nL'equipe ProfilHub",
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[user.email],
                        fail_silently=True,
                    )
            except Exception:
                pass

            return JsonResponse({'status': 'ok'})
        return JsonResponse({'status': 'error', 'message': 'Nom et telephone requis'})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})
