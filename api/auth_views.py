"""Session, authentication and password reset endpoints for the web app."""
from django.conf import settings
from django.contrib.auth import logout
from django.contrib.auth.forms import PasswordResetForm, SetPasswordForm
from django.utils.decorators import method_decorator
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from users.forms import ConnexionForm, InscriptionForm
from users.services import (
    AccountError, check_signup_allowed, log_in, register, request_password_reset, user_from_reset_link,
)

from .app_views import AppAPIView, me_payload

RESET_SENT = 'Si un compte existe avec cet email, un lien de réinitialisation vient d’être envoyé.'


class PublicAPIView(AppAPIView):
    """Endpoint open to anonymous users that still requires a CSRF token.

    DRF only checks CSRF for authenticated sessions, so it is enforced here
    explicitly to prevent login CSRF and cross-site sign-ups.
    """

    permission_classes = [AllowAny]

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method not in ('GET', 'HEAD', 'OPTIONS'):
            SessionAuthentication().enforce_csrf(request)


def _errors(form):
    return Response({'errors': form.errors.get_json_data()}, status=status.HTTP_400_BAD_REQUEST)


def _safe_next(request, url):
    if url and url.startswith('/') and url_has_allowed_host_and_scheme(
        url, allowed_hosts={request.get_host()}, require_https=request.is_secure(),
    ):
        return url
    return settings.LOGIN_REDIRECT_URL


@method_decorator(ensure_csrf_cookie, name='dispatch')
class SessionView(PublicAPIView):
    def get(self, request):
        if not (request.user and request.user.is_authenticated):
            return Response({'authenticated': False, 'user': None})
        return Response({'authenticated': True, 'user': me_payload(request)})


class LoginView(PublicAPIView):
    def post(self, request):
        form = ConnexionForm(request, data={
            'username': request.data.get('username', ''),
            'password': request.data.get('password', ''),
        })
        try:
            log_in(request, form)
        except AccountError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'next': _safe_next(request, request.data.get('next'))})


class LogoutView(PublicAPIView):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class SignupView(PublicAPIView):
    def post(self, request):
        try:
            check_signup_allowed(request)
        except AccountError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        form = InscriptionForm({
            key: request.data.get(key, '') for key in ('username', 'email', 'password1', 'password2')
        })
        if not form.is_valid():
            return _errors(form)
        register(request, form)
        return Response({'next': settings.LOGIN_REDIRECT_URL}, status=status.HTTP_201_CREATED)


class PasswordResetView(PublicAPIView):
    def post(self, request):
        form = PasswordResetForm({'email': request.data.get('email', '')})
        if not form.is_valid():
            return _errors(form)
        request_password_reset(request, form)
        return Response({'detail': RESET_SENT})


class PasswordResetValidateView(PublicAPIView):
    def post(self, request):
        user = user_from_reset_link(request.data.get('uid', ''), request.data.get('token', ''))
        return Response({'valid': user is not None})


class PasswordResetConfirmView(PublicAPIView):
    def post(self, request):
        user = user_from_reset_link(request.data.get('uid', ''), request.data.get('token', ''))
        if user is None:
            return Response({'detail': 'Ce lien est invalide ou a expiré.'}, status=status.HTTP_400_BAD_REQUEST)
        form = SetPasswordForm(user, {
            key: request.data.get(key, '') for key in ('new_password1', 'new_password2')
        })
        if not form.is_valid():
            return _errors(form)
        form.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
