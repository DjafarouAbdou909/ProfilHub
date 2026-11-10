from django.db import models
from django.contrib.auth.models import User


class Notification(models.Model):
    TYPE_SCAN = 'scan'
    TYPE_INSCRIPTION = 'inscription'
    TYPE_CV = 'cv'
    TYPE_CHOICES = [
        (TYPE_SCAN, 'Nouveau scan'),
        (TYPE_INSCRIPTION, 'Inscription'),
        (TYPE_CV, 'CV téléchargé'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default=TYPE_SCAN)
    message = models.TextField()
    lu = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Notification'
        verbose_name_plural = 'Notifications'
        ordering = ['-created_at']
        indexes = [models.Index(fields=['user', 'lu'])]

    def __str__(self):
        return f'{self.user.username} — {self.message[:40]}'
