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
    telephone = forms.CharField(max_length=20, validators=[telephone_validator])
    message = forms.CharField(max_length=1000, required=False)

    class Meta:
        model = Visiteur
        fields = ['nom', 'telephone', 'email', 'message']
