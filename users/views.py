import uuid
import logging
from django.shortcuts import render, redirect
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.utils import timezone
from .forms import InscriptionForm, ConnexionForm
from .models import EmailVerificationToken
from .email_utils import envoyer_email_verification

logger = logging.getLogger(__name__)


def inscription(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')

    if request.method == 'POST':
        form = InscriptionForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)

            envoyer_email_verification(request, user)

            messages.success(request, f'Bienvenue {user.username} ! Vérifiez votre email pour activer votre compte.')
            return redirect('profiles:dashboard')
    else:
        form = InscriptionForm()

    return render(request, 'users/inscription.html', {'form': form})


def connexion(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')

    if request.method == 'POST':
        form = ConnexionForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            next_url = request.GET.get('next', 'profiles:dashboard')
            return redirect(next_url)
        else:
            messages.error(request, 'Identifiants incorrects.')
    else:
        form = ConnexionForm()

    return render(request, 'users/connexion.html', {'form': form})


@login_required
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
        messages.error(request, 'Ce lien a expiré. Demandez un nouveau lien.')
        return redirect('users:renvoyer_verification')

    token_obj.verified = True
    token_obj.save()
    messages.success(request, 'Votre compte est maintenant vérifié !')
    return redirect('profiles:dashboard')


@login_required
def renvoyer_verification(request):
    token_obj, created = EmailVerificationToken.objects.get_or_create(user=request.user)

    if not created:
        token_obj.token = uuid.uuid4()
        token_obj.created_at = timezone.now()
        token_obj.save()

    if envoyer_email_verification(request, request.user):
        messages.success(request, 'Un nouvel email de vérification a été envoyé !')
    else:
        messages.error(request, "Erreur lors de l'envoi. Vérifiez votre adresse email.")

    return redirect('profiles:dashboard')
