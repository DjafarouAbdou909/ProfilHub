"""Profile business logic shared by the Django views and the API."""
import logging

import cloudinary.uploader
from cloudinary.exceptions import Error as CloudinaryError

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


def save_profile_form(form, user):
    """Save a valid ProfileForm, uploading the photo and CV if provided.

    Raises UploadError, leaving the profile unchanged, if an upload fails.
    """
    profile = form.save(commit=False)
    try:
        photo = form.cleaned_data.get('photo')
        if photo:
            profile.photo = upload_to_cloudinary(photo, f'profiles/{user.username}/avatar')
        cv = form.cleaned_data.get('cv')
        if cv:
            profile.cv = upload_to_cloudinary(cv, f'profiles/{user.username}/cv.pdf', resource_type='raw')
    except CloudinaryError as exc:
        logger.exception('Cloudinary upload failed for %s', user.username)
        raise UploadError("L'envoi du fichier a échoué. Veuillez réessayer.") from exc
    profile.save()
    return profile


def is_request_too_large(request, limit):
    try:
        return int(request.META.get('CONTENT_LENGTH') or 0) > limit
    except ValueError:
        return False
