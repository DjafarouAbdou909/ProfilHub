from django.contrib import admin
from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('user', 'type', 'message', 'lu', 'created_at')
    list_filter = ('type', 'lu')
    search_fields = ('user__username', 'message')
    readonly_fields = ('created_at',)
