"""Test helpers."""
from .models import EmailVerificationToken


def verify(user):
    """Mark the user's email as confirmed, which publishes their profile."""
    EmailVerificationToken.objects.update_or_create(user=user, defaults={'verified': True})
    return user
