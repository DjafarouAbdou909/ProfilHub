from rest_framework import permissions

from .models import PartnerApiKey


class HasPartnerApiKey(permissions.BasePermission):
    message = "Une clé API est requise (en-tête 'Authorization: Api-Key <clé>')."

    def has_permission(self, request, view):
        return isinstance(request.auth, PartnerApiKey)
