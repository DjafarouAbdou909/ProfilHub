"""Profile business logic shared by the Django views and the API."""
import logging
import time

import cloudinary.uploader
from django.conf import settings
from django.core.files.storage import FileSystemStorage

logger = logging.getLogger(__name__)


class UploadError(Exception):
    """A photo or CV could not be stored."""

PHOTO_EXTENSIONS = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'}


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


def store_locally(file, name):
    """Development storage in MEDIA_ROOT. Returns a cache-busted URL path."""
    storage = FileSystemStorage()
    directory = name.rsplit('/', 1)[0]
    stem = name.rsplit('/', 1)[1].split('.')[0]
    if storage.exists(directory):
        for existing in storage.listdir(directory)[1]:
            if existing.split('.')[0] == stem:
                storage.delete(f'{directory}/{existing}')
    saved = storage.save(name, file)
    return f'{storage.url(saved)}?v={int(time.time())}'


def is_local_media_url(url):
    return settings.LOCAL_MEDIA and str(url or '').startswith(settings.MEDIA_URL)


def cloudinary_configured():
    return all(settings.CLOUDINARY_STORAGE.get(key) for key in ('CLOUD_NAME', 'API_KEY', 'API_SECRET'))


def save_profile_form(form, user):
    """Save a valid ProfileForm, uploading the photo and CV if provided.

    Raises UploadError, leaving the profile unchanged, if an upload fails.
    """
    profile = form.save(commit=False)
    photo = form.cleaned_data.get('photo')
    cv = form.cleaned_data.get('cv')
    if (photo or cv) and not settings.LOCAL_MEDIA and not cloudinary_configured():
        raise UploadError(
            "L'envoi de fichiers n'est pas configuré sur ce serveur (clés Cloudinary manquantes)."
        )
    folder = f'profiles/{user.username}'
    try:
        if settings.LOCAL_MEDIA:
            if photo:
                profile.photo = store_locally(photo, f'{folder}/avatar.{PHOTO_EXTENSIONS[photo.content_type]}')
            if cv:
                profile.cv = store_locally(cv, f'{folder}/cv.pdf')
        else:
            if photo:
                profile.photo = upload_to_cloudinary(photo, f'{folder}/avatar')
            if cv:
                profile.cv = upload_to_cloudinary(cv, f'{folder}/cv.pdf', resource_type='raw')
    except Exception as exc:
        # Storage boundary: network, SDK and disk errors alike must not
        # surface as a 500; the profile is left unchanged.
        logger.exception('Upload failed for %s', user.username)
        raise UploadError("L'envoi du fichier a échoué. Veuillez réessayer.") from exc
    profile.save()
    return profile


def is_request_too_large(request, limit):
    try:
        return int(request.META.get('CONTENT_LENGTH') or 0) > limit
    except ValueError:
        return False
