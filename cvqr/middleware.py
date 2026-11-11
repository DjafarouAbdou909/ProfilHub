from django.conf import settings
from django.core.exceptions import MiddlewareNotUsed
from django.http import HttpResponsePermanentRedirect


class RedirectToCanonicalOrigin:
    """Permanently redirect every request to settings.REDIRECT_TO.

    Used on a retired deployment so that links and QR codes encoding the old
    address lead to the new one. Disabled when REDIRECT_TO is empty.
    """

    def __init__(self, get_response):
        if not settings.REDIRECT_TO:
            raise MiddlewareNotUsed
        self.target = settings.REDIRECT_TO

    def __call__(self, request):
        return HttpResponsePermanentRedirect(self.target + request.get_full_path())
