"""Serve the React single-page app built by Vite (frontend/)."""
import json
from functools import lru_cache

from django.conf import settings
from django.contrib import messages
from django.shortcuts import render

ENTRY = 'src/main.tsx'
MANIFEST = settings.BASE_DIR / 'frontend' / 'dist' / 'app' / '.vite' / 'manifest.json'
STATIC_PREFIX = 'app/'


def _load_manifest():
    with MANIFEST.open() as fh:
        return json.load(fh)


@lru_cache(maxsize=1)
def _cached_manifest():
    return _load_manifest()


def entry_assets():
    """Static paths of the entry script, its CSS and the chunks to preload."""
    manifest = _load_manifest() if settings.DEBUG else _cached_manifest()
    entry = manifest[ENTRY]
    return {
        'script': STATIC_PREFIX + entry['file'],
        'styles': [STATIC_PREFIX + css for css in entry.get('css', [])],
        'preloads': [STATIC_PREFIX + manifest[name]['file'] for name in entry.get('imports', [])],
    }


MESSAGE_LEVELS = {messages.SUCCESS: 'success', messages.ERROR: 'error', messages.WARNING: 'error'}


def spa(request, **kwargs):
    """Serve the React app. Access control is done by the app and the API."""
    pending = [
        {'level': MESSAGE_LEVELS.get(message.level, 'info'), 'message': str(message)}
        for message in messages.get_messages(request)
    ]
    return render(request, 'spa.html', {
        'assets': entry_assets(),
        'django_messages': pending,
        'indexable': request.path == '/',
    })
