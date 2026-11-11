from django.urls import reverse
from rest_framework import serializers

from profiles.models import Profile


class LinksSerializer(serializers.Serializer):
    linkedin = serializers.URLField(allow_blank=True)
    github = serializers.URLField(allow_blank=True)
    portfolio = serializers.URLField(allow_blank=True)


class QRCodeSerializer(serializers.Serializer):
    target_url = serializers.URLField(help_text='URL encodée dans le QR code.')
    png_url = serializers.URLField()
    svg_url = serializers.URLField()


class PublicProfileSerializer(serializers.ModelSerializer):
    """Public profile, limited to what the public page already shows."""

    username = serializers.CharField(source='user.username')
    display_name = serializers.CharField(source='get_display_name')
    initials = serializers.CharField(source='get_initiales')
    title = serializers.CharField(source='poste')
    location = serializers.CharField(source='localisation')
    photo_url = serializers.SerializerMethodField()
    cv_url = serializers.SerializerMethodField()
    contact_email = serializers.EmailField(source='email_contact')
    contact_phone = serializers.CharField(source='telephone_contact')
    links = serializers.SerializerMethodField()
    profile_url = serializers.SerializerMethodField()
    vcard_url = serializers.SerializerMethodField()
    qr_code = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'username', 'display_name', 'initials', 'title', 'location', 'bio',
            'photo_url', 'cv_url', 'contact_email', 'contact_phone', 'links',
            'profile_url', 'vcard_url', 'qr_code', 'updated_at',
        ]

    def _absolute(self, viewname, username):
        return self.context['request'].build_absolute_uri(reverse(viewname, args=[username]))

    def get_photo_url(self, profile) -> str | None:
        return profile.photo or None

    def get_cv_url(self, profile) -> str | None:
        if not profile.has_cv():
            return None
        return self._absolute('profiles:telecharger_cv', profile.user.username)

    def get_links(self, profile) -> LinksSerializer:
        return LinksSerializer({
            'linkedin': profile.linkedin,
            'github': profile.github,
            'portfolio': profile.portfolio,
        }).data

    def get_profile_url(self, profile) -> str:
        return self._absolute('profiles:page_publique', profile.user.username)

    def get_vcard_url(self, profile) -> str:
        return self._absolute('profiles:telecharger_vcard', profile.user.username)

    def get_qr_code(self, profile) -> QRCodeSerializer:
        from qr.utils import build_profile_qr_url

        username = profile.user.username
        return QRCodeSerializer({
            'target_url': build_profile_qr_url(username),
            'png_url': self._absolute('api:v1:profile-qr-png', username),
            'svg_url': self._absolute('api:v1:profile-qr-svg', username),
        }).data
