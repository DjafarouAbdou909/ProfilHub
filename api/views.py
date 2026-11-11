import io

from django.contrib.auth.models import User
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema, extend_schema_view
from PIL import Image
from rest_framework.generics import RetrieveAPIView
from rest_framework.views import APIView

from profiles.models import Profile
from qr.utils import build_profile_qr_url, generer_qr_png_bytes, generer_qr_svg_bytes
from users.models import VERIFIED

from .authentication import PartnerApiKeyAuthentication
from .permissions import HasPartnerApiKey
from .serializers import PublicProfileSerializer
from .throttling import PartnerKeyThrottle, PublicImageThrottle

QR_MIN_SIZE = 64
QR_MAX_SIZE = 1024
QR_CACHE_SECONDS = 24 * 60 * 60


def _active_user(username):
    return get_object_or_404(User, username=username, is_active=True, **VERIFIED)


@extend_schema_view(get=extend_schema(
    operation_id='get_profile',
    summary='Profil public',
    description=(
        "Retourne le profil public d'un utilisateur ProfilHub. Ces informations "
        'sont celles déjà visibles sur sa page publique. Requiert une clé API.'
    ),
    tags=['Profils'],
    responses={200: PublicProfileSerializer, 401: OpenApiResponse(description='Clé API manquante ou invalide'),
               404: OpenApiResponse(description='Profil introuvable')},
))
class PublicProfileView(RetrieveAPIView):
    serializer_class = PublicProfileSerializer
    authentication_classes = [PartnerApiKeyAuthentication]
    permission_classes = [HasPartnerApiKey]
    throttle_classes = [PartnerKeyThrottle]

    def get_object(self):
        user = _active_user(self.kwargs['username'])
        return get_object_or_404(Profile.objects.select_related('user'), user=user)


class _QRImageView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [PublicImageThrottle]
    content_type = None

    def render_image(self, url):
        raise NotImplementedError

    def get(self, request, username):
        user = _active_user(username)
        response = HttpResponse(self.render_image(build_profile_qr_url(user.username)),
                                content_type=self.content_type)
        response['Cache-Control'] = f'public, max-age={QR_CACHE_SECONDS}'
        response['Access-Control-Allow-Origin'] = '*'
        return response


@extend_schema_view(get=extend_schema(
    operation_id='get_profile_qr_png',
    summary='QR code (PNG)',
    description=(
        'Image PNG du QR code pointant vers la page publique. Accessible sans clé '
        'afin de pouvoir être intégrée directement dans une balise <img>.'
    ),
    tags=['QR codes'],
    auth=[],
    parameters=[OpenApiParameter('size', OpenApiTypes.INT, description=f'Côté en pixels ({QR_MIN_SIZE}–{QR_MAX_SIZE}).')],
    responses={(200, 'image/png'): OpenApiTypes.BINARY, 404: OpenApiResponse(description='Profil introuvable')},
))
class QRCodePngView(_QRImageView):
    content_type = 'image/png'

    def render_image(self, url):
        png = generer_qr_png_bytes(url)
        try:
            size = int(self.request.query_params.get('size', ''))
        except ValueError:
            return png
        size = max(QR_MIN_SIZE, min(QR_MAX_SIZE, size))
        with Image.open(io.BytesIO(png)) as img:
            resized = img.resize((size, size), Image.Resampling.NEAREST)
            buffer = io.BytesIO()
            resized.save(buffer, format='PNG')
        return buffer.getvalue()


@extend_schema_view(get=extend_schema(
    operation_id='get_profile_qr_svg',
    summary='QR code (SVG)',
    description='Image SVG vectorielle du QR code. Accessible sans clé.',
    tags=['QR codes'],
    auth=[],
    responses={(200, 'image/svg+xml'): OpenApiTypes.BINARY, 404: OpenApiResponse(description='Profil introuvable')},
))
class QRCodeSvgView(_QRImageView):
    content_type = 'image/svg+xml'

    def render_image(self, url):
        return generer_qr_svg_bytes(url)
