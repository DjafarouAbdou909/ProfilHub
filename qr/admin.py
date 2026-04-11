from django.contrib import admin
from .models import QRCode


@admin.register(QRCode)
class QRCodeAdmin(admin.ModelAdmin):
    list_display = ('user', 'url_cible', 'created_at', 'updated_at')
    readonly_fields = ('created_at', 'updated_at', 'image')
    search_fields = ('user__username',)
