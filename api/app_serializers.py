"""Serializers for the internal API used by the ProfilHub web app."""
from django.urls import reverse
from rest_framework import serializers

from analytics.models import Scan, Visiteur
from notifications.models import Notification
from profiles.models import Profile


class OwnerProfileSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(source='get_display_name', read_only=True)
    initials = serializers.CharField(source='get_initiales', read_only=True)
    completion_percent = serializers.IntegerField(read_only=True)
    photo_url = serializers.SerializerMethodField()
    has_cv = serializers.BooleanField(read_only=True)
    cv_url = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'full_name', 'poste', 'ecole', 'localisation', 'bio', 'email_contact', 'telephone_contact',
            'linkedin', 'github', 'portfolio',
            'display_name', 'initials', 'completion_percent',
            'photo_url', 'has_cv', 'cv_url', 'updated_at',
        ]
        read_only_fields = fields

    def get_photo_url(self, profile) -> str | None:
        return profile.photo or None

    def get_cv_url(self, profile) -> str | None:
        if not profile.has_cv():
            return None
        return reverse('profiles:telecharger_cv', args=[profile.user.username])


class ScanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Scan
        fields = ['source', 'event', 'created_at']


class VisiteurSerializer(serializers.ModelSerializer):
    telephone_wa = serializers.CharField(read_only=True)

    class Meta:
        model = Visiteur
        fields = ['id', 'nom', 'telephone', 'telephone_wa', 'email', 'message', 'created_at']


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'type', 'message', 'lu', 'created_at']
