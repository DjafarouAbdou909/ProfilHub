from django.db import models
from django.contrib.auth.models import User


class Scan(models.Model):
    SOURCE_QR = 'qr'
    SOURCE_DIRECT = 'direct'
    SOURCE_EVENT = 'event'
    SOURCE_CHOICES = [
        (SOURCE_QR, 'QR Code'),
        (SOURCE_DIRECT, 'Lien direct'),
        (SOURCE_EVENT, 'Evenement'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='scans')
    source = models.CharField(max_length=10, choices=SOURCE_CHOICES, default=SOURCE_DIRECT)
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    user_agent = models.TextField(blank=True)
    event = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Scan'
        ordering = ['-created_at']

    def __str__(self):
        return f'Scan de {self.user.username}'


class EmailRappel(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='emails_rappel')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Email de rappel'


class Visiteur(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='visiteurs')
    nom = models.CharField('Nom complet', max_length=100)
    telephone = models.CharField('Telephone', max_length=20, blank=True)
    email = models.EmailField('Email', blank=True, null=True)
    message = models.TextField('Message', blank=True)
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Visiteur identifie'
        ordering = ['-created_at']
        indexes = [models.Index(fields=['user', 'ip_address', 'created_at'])]

    def __str__(self):
        return f'{self.nom} a visite {self.user.username}'

    @property
    def telephone_wa(self):
        """Phone number in the digits-only format expected by wa.me links."""
        return ''.join(c for c in self.telephone if c.isdigit())
