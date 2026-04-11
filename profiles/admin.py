from django.contrib import admin
from .models import Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'full_name', 'poste', 'localisation', 'has_cv', 'updated_at')
    list_filter = ('localisation',)
    search_fields = ('user__username', 'full_name', 'bio')
    readonly_fields = ('created_at', 'updated_at')

    def has_cv(self, obj):
        return bool(obj.cv)
    has_cv.boolean = True
    has_cv.short_description = 'CV uploadé'
