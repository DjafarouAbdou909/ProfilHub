import logging
import uuid
from datetime import timedelta

import cloudinary.uploader
from django.conf import settings
from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils import timezone
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from .forms import InscriptionForm, ConnexionForm
from .models import EmailVerificationToken
from .backends import is_login_locked
from .email_utils import envoyer_email_verification

logger = logging.getLogger(__name__)

RESEND_COOLDOWN = timedelta(minutes=1)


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
        if is_login_locked(request, request.POST.get('username')):
            messages.error(request, 'Trop de tentatives de connexion. Réessayez dans 15 minutes.')
            return render(request, 'users/connexion.html', {'form': form}, status=429)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            next_url = request.POST.get('next') or request.GET.get('next')
            if not url_has_allowed_host_and_scheme(
                next_url,
                allowed_hosts={request.get_host()},
                require_https=request.is_secure(),
            ):
                next_url = settings.LOGIN_REDIRECT_URL
            return redirect(next_url)
        else:
            messages.error(request, 'Identifiants incorrects.')
    else:
        form = ConnexionForm()

    return render(request, 'users/connexion.html', {'form': form})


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
        messages.error(request, 'Ce lien a expiré. Demandez un nouveau lien.')
        return redirect('users:renvoyer_verification')

    token_obj.verified = True
    token_obj.save()
    messages.success(request, 'Votre compte est maintenant vérifié !')
    return redirect('profiles:dashboard')


@login_required
def renvoyer_verification(request):
    token_obj, created = EmailVerificationToken.objects.get_or_create(user=request.user)

    if token_obj.verified:
        messages.info(request, 'Votre compte est déjà vérifié.')
        return redirect('profiles:dashboard')

    if not created and timezone.now() - token_obj.created_at < RESEND_COOLDOWN:
        messages.error(request, 'Veuillez patienter une minute avant de redemander un email.')
        return redirect('profiles:dashboard')

    if not created:
        token_obj.token = uuid.uuid4()
        token_obj.created_at = timezone.now()
        token_obj.save()

    if envoyer_email_verification(request, request.user):
        messages.success(request, 'Un nouvel email de vérification a été envoyé !')
    else:
        messages.error(request, "Erreur lors de l'envoi. Vérifiez votre adresse email.")

    return redirect('profiles:dashboard')


def _supprimer_fichiers_cloudinary(username):
    """Best-effort removal of the user's uploaded photo and CV."""
    for public_id, resource_type in (
        (f'profiles/{username}/avatar', 'image'),
        (f'profiles/{username}/cv.pdf', 'raw'),
    ):
        try:
            cloudinary.uploader.destroy(public_id, resource_type=resource_type, invalidate=True)
        except Exception:
            logger.exception('Failed to delete Cloudinary asset %s', public_id)


@login_required
def supprimer_compte(request):
    user = request.user
    if user.is_superuser:
        messages.error(request, "Un compte administrateur ne peut pas être supprimé depuis cette page.")
        return redirect('profiles:dashboard')

    error = None
    if request.method == 'POST':
        if user.check_password(request.POST.get('password', '')):
            username = user.username
            logout(request)
            user.delete()
            _supprimer_fichiers_cloudinary(username)
            messages.success(request, 'Votre compte et vos données ont été supprimés.')
            return redirect('profiles:accueil')
        error = 'Mot de passe incorrect.'

    return render(request, 'users/supprimer_compte.html', {'error': error})
