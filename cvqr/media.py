from django.conf import settings
from django.utils.csp import CSP
from django.views.decorators.clickjacking import xframe_options_sameorigin
from django.views.decorators.csp import csp_override
from django.views.static import serve


@xframe_options_sameorigin
@csp_override({**settings.SECURE_CSP, 'frame-ancestors': [CSP.SELF]})
def local_media(request, path):
    """Serve uploaded files in development. Framing by the site itself is
    allowed so the public profile can preview a local CV."""
    return serve(request, path, document_root=settings.MEDIA_ROOT)
