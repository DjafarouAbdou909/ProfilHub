from django import forms
from .models import Profile


class ProfileForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = [
            'full_name', 'poste', 'localisation',
            'bio', 'email_contact',
            'photo', 'cv',
            'linkedin', 'github', 'portfolio',
        ]
        widgets = {
            'full_name': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Votre nom complet',
            }),
            'poste': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Développeur Full Stack',
            }),
            'localisation': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Abidjan, côte d\'ivoire',
            }),
            'bio': forms.Textarea(attrs={
                'class': 'form-control',
                'rows': 4,
                'placeholder': 'Parlez de vous en quelques lignes...',
            }),
            'email_contact': forms.EmailInput(attrs={
                'class': 'form-control',
                'placeholder': 'exemple@gmail.com',
            }),
            'photo': forms.FileInput(attrs={'class': 'form-control', 'accept': 'image/*'}),
            'cv': forms.FileInput(attrs={'class': 'form-control', 'accept': 'application/pdf'}),
            'linkedin': forms.URLInput(attrs={
                'class': 'form-control',
                'placeholder': 'https://linkedin.com/in/votre-profil',
            }),
            'github': forms.URLInput(attrs={
                'class': 'form-control',
                'placeholder': 'https://github.com/votre-pseudo',
            }),
            'portfolio': forms.URLInput(attrs={
                'class': 'form-control',
                'placeholder': 'https://votre-portfolio.com',
            }),
        }
        labels = {
            'full_name': 'Nom complet',
            'poste': 'Poste / Titre',
            'localisation': 'Localisation',
            'bio': 'Bio',
            'email_contact': 'Email de contact',
            'photo': 'Photo de profil',
            'cv': 'CV (PDF uniquement)',
            'linkedin': 'LinkedIn',
            'github': 'GitHub',
            'portfolio': 'Portfolio',
        }

    def clean_cv(self):
    cv = self.cleaned_data.get('cv')
    if cv and hasattr(cv, 'name'):  # Seulement si c'est un nouveau fichier
        if not cv.name.lower().endswith('.pdf'):
            raise forms.ValidationError('Seuls les fichiers PDF sont acceptés.')
        if cv.size > 5 * 1024 * 1024:
            raise forms.ValidationError('Le fichier ne doit pas dépasser 5 Mo.')
    return cv

def clean_photo(self):
    photo = self.cleaned_data.get('photo')
    if photo and hasattr(photo, 'name'):  # Seulement si c'est un nouveau fichier
        allowed = ['image/jpeg', 'image/png', 'image/webp']
        if hasattr(photo, 'content_type') and photo.content_type not in allowed:
            raise forms.ValidationError('Formats acceptés : JPG, PNG, WEBP.')
        if photo.size > 2 * 1024 * 1024:
            raise forms.ValidationError('La photo ne doit pas dépasser 2 Mo.')
    return photo
    
