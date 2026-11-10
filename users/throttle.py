"""Database-backed rate limiting shared by all application workers."""
import hashlib
import random
from datetime import timedelta

from django.utils import timezone

from .models import ThrottleEvent

RETENTION = timedelta(days=1)


def _digest(key):
    return hashlib.sha256(key.encode()).hexdigest()


def is_limited(key, limit, window):
    """True if `key` already has `limit` events within `window`."""
    since = timezone.now() - window
    return ThrottleEvent.objects.filter(key=_digest(key), created_at__gte=since).count() >= limit


def record(key):
    ThrottleEvent.objects.create(key=_digest(key))
    if random.random() < 0.01:
        ThrottleEvent.objects.filter(created_at__lt=timezone.now() - RETENTION).delete()


def consume(key, limit, window):
    """Record an event unless the limit is reached. Return True if allowed."""
    if is_limited(key, limit, window):
        return False
    record(key)
    return True


def clear(key):
    ThrottleEvent.objects.filter(key=_digest(key)).delete()
