from django.apps import AppConfig


class UsersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'users'
    verbose_name = 'Utilisateurs'

    def ready(self):
        import users.backends  # noqa: F401  (registers login signal handlers)
