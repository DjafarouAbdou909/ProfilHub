from django.contrib import messages
from django.contrib.auth import logout
from django.shortcuts import redirect
from django.views.decorators.http import require_POST

from .models import EmailVerificationToken


@require_POST
def deconnexion(request):
    logout(request)
    messages.info(request, 'Vous avez été déconnecté.')
    return redirect('profiles:accueil')


def verifier_email(request, token):
    try:
        token_obj = EmailVerificationToken.objects.get(token=token)
    except EmailVerificationToken.DoesNotExist:
        messages.error(request, 'Lien de vérification invalide.')
        return redirect('profiles:accueil')

    if token_obj.verified:
        messages.info(request, 'Votre compte est déjà vérifié.')
        return redirect('profiles:dashboard')

    if token_obj.is_expired():
        messages.error(request, 'Ce lien a expiré. Demandez un nouveau lien depuis votre tableau de bord.')
        return redirect('profiles:dashboard')

    token_obj.verified = True
    token_obj.save()
    messages.success(request, 'Votre compte est maintenant vérifié !')
    return redirect('profiles:dashboard')
