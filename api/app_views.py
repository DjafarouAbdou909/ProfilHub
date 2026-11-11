"""Internal API for the ProfilHub web app (session auth + CSRF).

Not part of the public partner API and not documented in the OpenAPI schema.
"""
from datetime import timedelta

from django.db.models import Count, Q
from django.urls import reverse
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from analytics.models import Visiteur
from analytics.utils import get_stats
from notifications.models import Notification
from notifications.utils import marquer_tout_lu
from profiles.forms import MAX_PROFILE_REQUEST_SIZE, ProfileForm
from profiles.models import Profile
from profiles.services import UploadError, is_request_too_large, save_profile_form
from qr.utils import build_profile_qr_url
from users.models import is_email_verified
from users.services import AccountError, change_password, deactivate_account, resend_verification

from .app_serializers import (
    NotificationSerializer, OwnerProfileSerializer, ScanSerializer, VisiteurSerializer,
)

PROFILE_FIELDS = [
    'full_name', 'poste', 'ecole', 'localisation', 'bio', 'email_contact', 'telephone_contact',
    'linkedin', 'github', 'portfolio',
]
NOTIFICATIONS_PAGE_SIZE = 100
VISITORS_PAGE_SIZE = 500


class AppAPIView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    schema = None  # internal: excluded from the public OpenAPI schema


def _error(message, code=status.HTTP_400_BAD_REQUEST):
    return Response({'detail': message}, status=code)


def me_payload(request):
    user = request.user
    profile, _ = Profile.objects.get_or_create(user=user)
    return {
        'username': user.username,
        'email': user.email,
        'email_verified': is_email_verified(user),
        'is_superuser': user.is_superuser,
        'date_joined': user.date_joined,
        'unread_notifications': Notification.objects.filter(user=user, lu=False).count(),
        'profile_url': request.build_absolute_uri(profile.get_absolute_url()),
        'qr_target_url': build_profile_qr_url(user.username),
        'urls': {
            'qr_image': reverse('qr:image'),
            'qr_png': reverse('qr:dl_png'),
            'qr_svg': reverse('qr:dl_svg'),
        },
        'profile': OwnerProfileSerializer(profile).data,
    }


@method_decorator(ensure_csrf_cookie, name='dispatch')
class MeView(AppAPIView):
    def get(self, request):
        return Response(me_payload(request))


class ProfileView(AppAPIView):
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        return Response(OwnerProfileSerializer(profile).data)

    def patch(self, request):
        if is_request_too_large(request, MAX_PROFILE_REQUEST_SIZE):
            return _error('Fichiers trop volumineux (photo 2 Mo, CV 5 Mo maximum).',
                          status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        profile, _ = Profile.objects.get_or_create(user=request.user)
        # PATCH semantics: start from current values, override with sent fields.
        data = {field: getattr(profile, field) for field in PROFILE_FIELDS}
        data.update({key: request.data[key] for key in PROFILE_FIELDS if key in request.data})
        form = ProfileForm(data, request.FILES, instance=profile)
        if not form.is_valid():
            return Response({'errors': form.errors.get_json_data()}, status=status.HTTP_400_BAD_REQUEST)
        try:
            profile = save_profile_form(form, request.user)
        except UploadError as exc:
            return _error(str(exc), status.HTTP_502_BAD_GATEWAY)
        return Response(OwnerProfileSerializer(profile).data)


class StatsView(AppAPIView):
    def get(self, request):
        stats = get_stats(request.user)
        stats['derniers'] = ScanSerializer(stats['derniers'], many=True).data
        return Response(stats)


class VisitorsView(AppAPIView):
    def get(self, request):
        visiteurs = Visiteur.objects.filter(user=request.user)
        counts = visiteurs.aggregate(
            total=Count('id'),
            avec_email=Count('id', filter=Q(email__isnull=False) & ~Q(email='')),
            semaine=Count('id', filter=Q(created_at__gte=timezone.now() - timedelta(days=7))),
        )
        return Response({
            'counts': counts,
            'results': VisiteurSerializer(visiteurs[:VISITORS_PAGE_SIZE], many=True).data,
        })


class NotificationsView(AppAPIView):
    def get(self, request):
        notifications = list(Notification.objects.filter(user=request.user)[:NOTIFICATIONS_PAGE_SIZE])
        return Response({'results': NotificationSerializer(notifications, many=True).data})


class NotificationsReadView(AppAPIView):
    def post(self, request):
        marquer_tout_lu(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ResendVerificationView(AppAPIView):
    def post(self, request):
        try:
            return Response({'detail': resend_verification(request)})
        except AccountError as exc:
            return _error(str(exc), status.HTTP_429_TOO_MANY_REQUESTS)


class ChangePasswordView(AppAPIView):
    def post(self, request):
        try:
            errors = change_password(request, request.data)
        except AccountError as exc:
            return _error(str(exc), status.HTTP_429_TOO_MANY_REQUESTS)
        if errors:
            return Response({'detail': 'Vérifiez les champs indiqués.', 'errors': errors},
                            status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeactivateAccountView(AppAPIView):
    def post(self, request):
        try:
            deactivate_account(request, request.data.get('password', ''))
        except AccountError as exc:
            return _error(str(exc))
        return Response(status=status.HTTP_204_NO_CONTENT)
