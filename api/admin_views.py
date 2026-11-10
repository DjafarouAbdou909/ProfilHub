"""Superuser-only statistics for the admin panel."""
from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import BasePermission
from rest_framework.response import Response

from analytics.models import Scan, Visiteur
from analytics.utils import daily_counts
from profiles.models import Profile

from .app_serializers import OwnerProfileSerializer
from .app_views import AppAPIView


class IsSuperuser(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_superuser)


class AdminAPIView(AppAPIView):
    permission_classes = [IsSuperuser]


def _has_cv(user):
    profile = getattr(user, 'profile', None)
    return bool(profile and profile.cv)


class AdminOverviewView(AdminAPIView):
    def get(self, request):
        now = timezone.now()
        week, month = now - timedelta(days=7), now - timedelta(days=30)
        users = User.objects.aggregate(
            total=Count('id'),
            week=Count('id', filter=Q(date_joined__gte=week)),
            month=Count('id', filter=Q(date_joined__gte=month)),
        )
        visits = Scan.objects.aggregate(
            total=Count('id'),
            week=Count('id', filter=Q(created_at__gte=week)),
            today=Count('id', filter=Q(created_at__date=timezone.localdate())),
        )
        recent = User.objects.select_related('profile').order_by('-date_joined')[:8]
        top = User.objects.annotate(visits=Count('scans')).filter(visits__gt=0).order_by('-visits')[:5]
        return Response({
            'users': {**users, 'with_cv': Profile.objects.exclude(cv='').exclude(cv=None).count()},
            'visits': visits,
            'signups_per_day': daily_counts(User.objects.all(), 'date_joined', 14),
            'recent_users': [
                {'id': u.pk, 'username': u.username, 'date_joined': u.date_joined, 'has_cv': _has_cv(u)}
                for u in recent
            ],
            'top_profiles': [{'id': u.pk, 'username': u.username, 'visits': u.visits} for u in top],
        })


class AdminUserView(AdminAPIView):
    def get(self, request, user_id):
        user = get_object_or_404(User.objects.select_related('profile'), pk=user_id)
        profile = getattr(user, 'profile', None)
        return Response({
            'id': user.pk,
            'username': user.username,
            'email': user.email,
            'is_active': user.is_active,
            'is_superuser': user.is_superuser,
            'date_joined': user.date_joined,
            'last_login': user.last_login,
            'profile_url': request.build_absolute_uri(f'/u/{user.username}/'),
            'visits': Scan.objects.filter(user=user).count(),
            'visitors': Visiteur.objects.filter(user=user).count(),
            'profile': OwnerProfileSerializer(profile).data if profile else None,
        })
