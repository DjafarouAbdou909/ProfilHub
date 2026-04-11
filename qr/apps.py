from django.apps import AppConfig


class QrConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'qr'
    verbose_name = 'QR Codes'

    def ready(self):
        import qr.signals  # noqa
