from datetime import timedelta

from django.contrib.auth.backends import ModelBackend
from django.contrib.auth.signals import user_logged_in, user_login_failed
from django.core.exceptions import PermissionDenied
from django.dispatch import receiver

from analytics.utils import get_client_ip

from . import throttle

LOGIN_WINDOW = timedelta(minutes=15)
# (key prefix, limit): per account and IP, per IP, and per account. The
# per-account limit is higher so a third party cannot easily lock a victim out.
LOGIN_LIMITS = (
    ('login-user-ip', 5),
    ('login-ip', 20),
    ('login-user', 30),
)


def _keys(request, username):
    username = (username or '').strip().lower()
    ip = get_client_ip(request) if request is not None else None
    return {
        'login-user-ip': f'login-user-ip:{username}:{ip}',
        'login-ip': f'login-ip:{ip}',
        'login-user': f'login-user:{username}',
    }


def is_login_locked(request, username):
    keys = _keys(request, username)
    return any(throttle.is_limited(keys[name], limit, LOGIN_WINDOW) for name, limit in LOGIN_LIMITS)


class ThrottledModelBackend(ModelBackend):
    """ModelBackend that refuses to authenticate while login is locked.

    Applies to every login form, including the Django admin.
    """

    def authenticate(self, request, username=None, password=None, **kwargs):
        if username is None:
            username = kwargs.get('username')
        if is_login_locked(request, username):
            raise PermissionDenied
        return super().authenticate(request, username=username, password=password, **kwargs)


@receiver(user_login_failed)
def enregistrer_echec(sender, credentials, request=None, **kwargs):
    for key in _keys(request, credentials.get('username')).values():
        throttle.record(key)


@receiver(user_logged_in)
def reinitialiser_echecs(sender, request, user, **kwargs):
    throttle.clear(_keys(request, user.get_username())['login-user-ip'])
