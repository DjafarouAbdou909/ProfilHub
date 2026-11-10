from django.contrib import admin, messages

from .models import PartnerApiKey


@admin.register(PartnerApiKey)
class PartnerApiKeyAdmin(admin.ModelAdmin):
    list_display = ('name', 'prefix', 'is_active', 'requests_per_hour', 'created_at', 'last_used_at')
    list_filter = ('is_active',)
    search_fields = ('name', 'contact_email', 'prefix')
    readonly_fields = ('prefix', 'created_at', 'last_used_at')
    fields = ('name', 'contact_email', 'is_active', 'requests_per_hour', 'prefix', 'created_at', 'last_used_at')

    def save_model(self, request, obj, form, change):
        clear_key = None
        if not change:
            generated, clear_key = PartnerApiKey.generate(name=obj.name)
            obj.prefix, obj.hashed_key = generated.prefix, generated.hashed_key
        super().save_model(request, obj, form, change)
        if clear_key:
            messages.warning(
                request,
                f'Clé API pour {obj.name} : {clear_key} — copiez-la maintenant, elle ne sera plus affichée.',
            )
