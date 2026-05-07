from django.contrib import admin
from .models import Scan
from .models import Visiteur

@admin.register(Scan)
class ScanAdmin(admin.ModelAdmin):
    list_display = ('user', 'source', 'event', 'ip_address', 'created_at')
    list_filter = ('source', 'created_at')
    search_fields = ('user__username', 'ip_address', 'event')
    readonly_fields = ('created_at',)
    date_hierarchy = 'created_at'

@admin.register(Visiteur)
class VisiteurAdmin(admin.ModelAdmin):
    list_display = ['user', 'nom', 'telephone', 'email', 'message']
