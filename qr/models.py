from django.db import models
from django.contrib.auth.models import User


class QRCode(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='qrcode')
    image = models.ImageField('Image QR Code', upload_to='qrcodes/', blank=True, null=True)
    url_cible = models.URLField('URL encodée', max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'QR Code'
        verbose_name_plural = 'QR Codes'

    def __str__(self):
        return f'QR Code de {self.user.username}'
