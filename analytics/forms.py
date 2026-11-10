from django import forms
from django.core.validators import RegexValidator

from .models import Visiteur

telephone_validator = RegexValidator(
    r'^\+?[0-9 ().-]{6,20}$',
    'Numéro de téléphone invalide.',
)


class VisiteurForm(forms.ModelForm):
    telephone = forms.CharField(max_length=20, validators=[telephone_validator])
    message = forms.CharField(max_length=1000, required=False)

    class Meta:
        model = Visiteur
        fields = ['nom', 'telephone', 'email', 'message']
