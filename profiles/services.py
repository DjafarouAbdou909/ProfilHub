"""Profile business logic shared by the Django views and the API."""
import logging

import cloudinary.uploader
from django.conf import settings

logger = logging.getLogger(__name__)


class UploadError(Exception):
    """A file could not be stored on Cloudinary."""


def upload_to_cloudinary(file, public_id, **options):
    result = cloudinary.uploader.upload(
        file,
        public_id=public_id,
        overwrite=True,
        invalidate=True,
        access_mode='public',
        **options,
    )
    return result['secure_url']


def cloudinary_configured():
    return all(settings.CLOUDINARY_STORAGE.get(key) for key in ('CLOUD_NAME', 'API_KEY', 'API_SECRET'))


def save_profile_form(form, user):
    """Save a valid ProfileForm, uploading the photo and CV if provided.

    Raises UploadError, leaving the profile unchanged, if an upload fails.
    """
    profile = form.save(commit=False)
    photo = form.cleaned_data.get('photo')
    cv = form.cleaned_data.get('cv')
    if (photo or cv) and not cloudinary_configured():
        raise UploadError(
            "L'envoi de fichiers n'est pas configuré sur ce serveur (clés Cloudinary manquantes)."
        )
    try:
        if photo:
            profile.photo = upload_to_cloudinary(photo, f'profiles/{user.username}/avatar')
        if cv:
            profile.cv = upload_to_cloudinary(cv, f'profiles/{user.username}/cv.pdf', resource_type='raw')
    except Exception as exc:
        # Third-party boundary: network errors and SDK errors alike must not
        # surface as a 500; the profile is left unchanged.
        logger.exception('Cloudinary upload failed for %s', user.username)
        raise UploadError("L'envoi du fichier a échoué. Veuillez réessayer.") from exc
    profile.save()
    return profile


def is_request_too_large(request, limit):
    try:
        return int(request.META.get('CONTENT_LENGTH') or 0) > limit
    except ValueError:
        return False
