import logging
from datetime import timedelta

from django.conf import settings
from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth import views as auth_views
from django.http import HttpResponseRedirect
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from .forms import InscriptionForm, ConnexionForm
from .models import EmailVerificationToken
from analytics.utils import get_client_ip

from . import throttle
from .backends import is_login_locked
from .email_utils import envoyer_email_verification
from .services import AccountError, delete_account, resend_verification

logger = logging.getLogger(__name__)

HOUR = timedelta(hours=1)
SIGNUP_LIMIT = 5
SIGNUP_ATTEMPT_LIMIT = 20
RESET_EMAIL_LIMIT = 3
RESET_IP_LIMIT = 10


def inscription(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')

    if request.method == 'POST':
        form = InscriptionForm(request.POST)
        ip = get_client_ip(request)
        signup_key = f'signup-ip:{ip}'
        # Every attempt counts, so the "email already used" error cannot be
        # used to probe many addresses for existing accounts.
        attempts_allowed = throttle.consume(f'signup-attempt-ip:{ip}', SIGNUP_ATTEMPT_LIMIT, HOUR)
        if not attempts_allowed or throttle.is_limited(signup_key, SIGNUP_LIMIT, HOUR):
            # Unbound form: rendering the bound one would run validation and
            # reveal whether the email is already registered.
            messages.error(request, 'Trop de tentatives depuis cette connexion. Réessayez plus tard.')
            form = InscriptionForm(initial={'username': request.POST.get('username', '')})
        elif form.is_valid():
            user = form.save()
            throttle.record(signup_key)
            login(request, user, backend='users.backends.ThrottledModelBackend')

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
        messages.error(request, 'Ce lien a expiré. Demandez un nouveau lien depuis votre tableau de bord.')
        return redirect('profiles:dashboard')

    token_obj.verified = True
    token_obj.save()
    messages.success(request, 'Votre compte est maintenant vérifié !')
    return redirect('profiles:dashboard')


@login_required
@require_POST
def renvoyer_verification(request):
    try:
        messages.success(request, resend_verification(request))
    except AccountError as exc:
        messages.error(request, str(exc))
    return redirect('profiles:dashboard')


@login_required
def supprimer_compte(request):
    if request.user.is_superuser:
        messages.error(request, "Un compte administrateur ne peut pas être supprimé depuis cette page.")
        return redirect('profiles:dashboard')

    error = None
    if request.method == 'POST':
        try:
            delete_account(request, request.POST.get('password', ''))
        except AccountError as exc:
            error = str(exc)
        else:
            messages.success(request, 'Votre compte et vos données ont été supprimés.')
            return redirect('profiles:accueil')

    return render(request, 'users/supprimer_compte.html', {'error': error})


class ThrottledPasswordResetView(auth_views.PasswordResetView):
    """Password reset limited per email address and per IP.

    Throttled requests get the same response as accepted ones, so the limit
    reveals nothing about which addresses have an account.
    """

    def form_valid(self, form):
        keys = [
            (f"reset-email:{form.cleaned_data['email'].strip().lower()}", RESET_EMAIL_LIMIT),
            (f'reset-ip:{get_client_ip(self.request)}', RESET_IP_LIMIT),
        ]
        if any(throttle.is_limited(key, limit, HOUR) for key, limit in keys):
            return HttpResponseRedirect(self.get_success_url())
        for key, _ in keys:
            throttle.record(key)
        return super().form_valid(form)
