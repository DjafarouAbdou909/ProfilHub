from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import User
from .models import EmailVerificationToken


@admin.register(EmailVerificationToken)
class EmailVerificationTokenAdmin(admin.ModelAdmin):
    list_display = ('user', 'verified', 'created_at')
    list_filter = ('verified',)
    search_fields = ('user__username',)
    readonly_fields = ('token', 'created_at')