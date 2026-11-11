from django.core.validators import RegexValidator
from django.db import models
from django.contrib.auth.models import User
from django.urls import reverse


def avatar_upload_path(instance, filename):
    return f'profiles/{instance.user.username}/avatar/{filename}'


def cv_upload_path(instance, filename):
    return f'profiles/{instance.user.username}/cv/{filename}'


phone_validator = RegexValidator(
    r'^\+?[0-9 ().-]{6,20}$', 'Numéro invalide : chiffres, espaces et + uniquement, par ex. +225 07 01 02 03 04.',
)


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    full_name = models.CharField('Nom complet', max_length=100, blank=True)
    bio = models.TextField('Bio', blank=True)
    email_contact = models.EmailField('Email de contact', blank=True)
    telephone_contact = models.CharField('Téléphone de contact', max_length=20, blank=True, validators=[phone_validator])
    poste = models.CharField('Poste / Titre', max_length=100, blank=True)
    ecole = models.CharField('École ou université', max_length=100, blank=True)
    localisation = models.CharField('Localisation', max_length=100, blank=True)
    photo = models.CharField('Photo de profil', blank=True, null=True, max_length=500)
    cv = models.CharField('CV (PDF)', blank=True, null=True, max_length=500)
    linkedin = models.URLField('LinkedIn', blank=True)
    github = models.URLField('GitHub', blank=True)
    portfolio = models.URLField('Portfolio', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Profil'
        verbose_name_plural = 'Profils'

    def __str__(self):
        return f'Profil de {self.user.username}'

    def get_absolute_url(self):
        return reverse('profiles:page_publique', kwargs={'username': self.user.username})

    def tel_uri(self):
        """Number for tel: links, without spaces or punctuation."""
        return ''.join(c for c in self.telephone_contact if c.isdigit() or c == '+')

    def get_display_name(self):
        return self.full_name or self.user.username

    def get_initiales(self):
        name = self.get_display_name()
        parts = name.strip().split()
        if len(parts) >= 2:
            return (parts[0][0] + parts[-1][0]).upper()
        return name[:2].upper() if name else '??'

    def has_cv(self):
        return bool(self.cv)

    def has_photo(self):
        return bool(self.photo)

    def completion_percent(self):
        """Share of key profile fields that are filled in, in percent."""
        fields = [self.photo, self.bio, self.cv, self.email_contact, self.linkedin]
        return 100 * sum(1 for value in fields if value) // len(fields)
