from django.db import models
from django.contrib.auth.models import User


class Scan(models.Model):
    """Enregistre chaque scan du QR code ou visite de la page publique."""

    SOURCE_QR = 'qr'
    SOURCE_DIRECT = 'direct'
    SOURCE_EVENT = 'event'
    SOURCE_CHOICES = [
        (SOURCE_QR, 'QR Code'),
        (SOURCE_DIRECT, 'Lien direct'),
        (SOURCE_EVENT, 'Événement'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='scans')
    source = models.CharField(max_length=10, choices=SOURCE_CHOICES, default=SOURCE_DIRECT)
    ip_address = models.GenericIPAddressField('Adresse IP', blank=True, null=True)
    user_agent = models.TextField('User Agent', blank=True)
    event = models.CharField('Événement', max_length=100, blank=True)
    created_at = models.DateTimeField('Date du scan', auto_now_add=True)

    class Meta:
        verbose_name = 'Scan'
        verbose_name_plural = 'Scans'
        ordering = ['-created_at']

    def __str__(self):
        return f'Scan de {self.user.username} — {self.created_at.strftime("%d/%m/%Y %H:%M")}'

class EmailRappel(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='emails_rappel')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Email de rappel'
