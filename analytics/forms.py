from django import forms
from django.core.validators import RegexValidator

from .models import Visiteur

telephone_validator = RegexValidator(
    r'^\+?[0-9 ().-]{6,20}$',
    'Numéro de téléphone invalide.',
)


# Letters, spaces, apostrophes and hyphens only: no ':', '/' or '.', so a
# name can never form a link in the email sent to the profile owner.
nom_validator = RegexValidator(r"^[^\W\d_](?:[^\W\d_]|[ '’-])*$", 'Nom invalide.')


class VisiteurForm(forms.ModelForm):
    nom = forms.CharField(max_length=100, validators=[nom_validator])
    telephone = forms.CharField(max_length=20, required=False, validators=[telephone_validator])
    message = forms.CharField(max_length=1000, required=False)

    class Meta:
        model = Visiteur
        fields = ['nom', 'telephone', 'email', 'message']

    def clean(self):
        data = super().clean()
        # The phone is optional, but the owner needs some way to reply.
        if not data.get('telephone') and not data.get('email') and 'telephone' not in self.errors and 'email' not in self.errors:
            self.add_error('telephone', 'Indiquez un téléphone ou un email pour être recontacté.')
        return data
