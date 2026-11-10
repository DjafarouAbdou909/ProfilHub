from django.utils import timezone
from rest_framework import authentication, exceptions

from .models import PartnerApiKey


class PartnerApiKeyAuthentication(authentication.BaseAuthentication):
    """Authenticate partners with `Authorization: Api-Key <key>`."""

    keyword = 'Api-Key'

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).decode('latin-1')
        if not header.startswith(f'{self.keyword} '):
            return None
        key = PartnerApiKey.from_clear_key(header[len(self.keyword) + 1:].strip())
        if key is None:
            raise exceptions.AuthenticationFailed('Clé API invalide ou révoquée.')
        PartnerApiKey.objects.filter(pk=key.pk).update(last_used_at=timezone.now())
        # No Django user is attached: the partner key is the principal.
        return (None, key)

    def authenticate_header(self, request):
        return self.keyword
