import uuid
import logging

from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.shortcuts import redirect
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from django.urls import reverse

from .models import EmailVerificationToken

logger = logging.getLogger(__name__)


def envoyer_email_verification(request, user):
    """Génère ou récupère le token et envoie l'email de vérification."""
    token_obj, _ = EmailVerificationToken.objects.get_or_create(user=user)

    lien = request.build_absolute_uri(
        reverse('users:verifier_email', kwargs={'token': str(token_obj.token)})
    )

    sujet = 'Vérifiez votre compte ProfilHub'
    message = f"""Bonjour {user.username},

Merci de vous être inscrit sur ProfilHub !

Cliquez sur le lien ci-dessous pour vérifier votre compte.
Ce lien expire dans 1 heure.

{lien}

Si vous n'avez pas créé de compte, ignorez cet email.

L'équipe ProfilLink"""

    try:
        send_mail(
            sujet,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        logger.info(f"Email de vérification envoyé à {user.email}")
        return True
    except Exception as e:
        logger.error(f"Erreur envoi email pour {user.email} : {e}")
        return False


@login_required
def renvoyer_verification(request):
    """Réinitialise le token et renvoie l'email de vérification."""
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
