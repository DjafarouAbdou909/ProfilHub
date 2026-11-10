from drf_spectacular.extensions import OpenApiAuthenticationExtension


class PartnerApiKeyScheme(OpenApiAuthenticationExtension):
    target_class = 'api.authentication.PartnerApiKeyAuthentication'
    name = 'PartnerApiKey'

    def get_security_definition(self, auto_schema):
        return {
            'type': 'apiKey',
            'in': 'header',
            'name': 'Authorization',
            'description': "Format : `Api-Key <votre clé>`. Clé fournie par ProfilHub.",
        }


def only_public_api(endpoints, **kwargs):
    """Document only the versioned partner API, not internal endpoints."""
    return [endpoint for endpoint in endpoints if endpoint[0].startswith('/api/v1/')]
