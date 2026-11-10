from datetime import timedelta

from rest_framework.throttling import BaseThrottle

from analytics.utils import get_client_ip
from users import throttle

HOUR = timedelta(hours=1)


class _DatabaseThrottle(BaseThrottle):
    """DRF throttle backed by the shared database throttle (all workers)."""

    def get_key_and_limit(self, request):
        raise NotImplementedError

    def allow_request(self, request, view):
        key, limit = self.get_key_and_limit(request)
        return throttle.consume(key, limit, HOUR)

    def wait(self):
        return HOUR.total_seconds()


class PartnerKeyThrottle(_DatabaseThrottle):
    """Per-partner hourly quota, configured on the key."""

    def get_key_and_limit(self, request):
        return f'api-key:{request.auth.pk}', request.auth.requests_per_hour


class PublicImageThrottle(_DatabaseThrottle):
    """Keyless QR image endpoints, limited per client IP."""

    LIMIT = 300

    def get_key_and_limit(self, request):
        return f'api-qr-ip:{get_client_ip(request)}', self.LIMIT
