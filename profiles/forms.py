import io

from django import forms
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image, ImageOps

from .models import Profile

MAX_PHOTO_SIZE = 2 * 1024 * 1024
MAX_CV_SIZE = 5 * 1024 * 1024
ALLOWED_PHOTO_TYPES = {'image/jpeg', 'image/png', 'image/webp'}
ALLOWED_PHOTO_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_PHOTO_PIXELS = 25_000_000
# Whole request body limit for the profile form (photo + CV + fields).
MAX_PROFILE_REQUEST_SIZE = MAX_PHOTO_SIZE + MAX_CV_SIZE + 1024 * 1024


def strip_image_metadata(photo):
    """Re-encode the image so EXIF data (GPS position, device...) is dropped."""
    photo.seek(0)
    with Image.open(photo) as img:
        image_format = img.format
        icc_profile = img.info.get('icc_profile')
        img = ImageOps.exif_transpose(img)
        if image_format == 'JPEG' and img.mode not in ('RGB', 'L'):
            img = img.convert('RGB')
        options = {'quality': 90} if image_format in ('JPEG', 'WEBP') else {}
        if icc_profile:
            options['icc_profile'] = icc_profile
        buffer = io.BytesIO()
        img.save(buffer, format=image_format, **options)
    return SimpleUploadedFile(photo.name, buffer.getvalue(), content_type=photo.content_type)


class ProfileForm(forms.ModelForm):
    # Files are uploaded to Cloudinary by the view; the model only stores URLs.
    photo = forms.ImageField(
        label='Photo de profil',
        required=False,
        widget=forms.FileInput(attrs={'class': 'form-control', 'accept': 'image/jpeg,image/png,image/webp'}),
    )
    cv = forms.FileField(
        label='CV (PDF uniquement)',
        required=False,
        widget=forms.FileInput(attrs={'class': 'form-control', 'accept': 'application/pdf'}),
    )

    class Meta:
        model = Profile
        fields = [
            'full_name', 'poste', 'ecole', 'localisation',
            'bio', 'email_contact', 'telephone_contact',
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
            'ecole': 'École ou université',
            'localisation': 'Localisation',
            'bio': 'Bio',
            'email_contact': 'Email de contact',
            'telephone_contact': 'Téléphone de contact',
            'linkedin': 'LinkedIn',
            'github': 'GitHub',
            'portfolio': 'Portfolio',
        }

    def clean_telephone_contact(self):
        return ' '.join(self.cleaned_data.get('telephone_contact', '').split())

    def clean_cv(self):
        cv = self.cleaned_data.get('cv')
        if not cv:
            return None
        if not cv.name.lower().endswith('.pdf'):
            raise forms.ValidationError('Seuls les fichiers PDF sont acceptés.')
        if cv.size > MAX_CV_SIZE:
            raise forms.ValidationError('Le fichier ne doit pas dépasser 5 Mo.')
        header = cv.read(5)
        cv.seek(0)
        if header != b'%PDF-':
            raise forms.ValidationError("Ce fichier n'est pas un PDF valide.")
        return cv

    def clean_photo(self):
        photo = self.cleaned_data.get('photo')
        if not photo:
            return None
        image_format = getattr(getattr(photo, 'image', None), 'format', None)
        if photo.content_type not in ALLOWED_PHOTO_TYPES or image_format not in ALLOWED_PHOTO_FORMATS:
            raise forms.ValidationError('Formats acceptés : JPG, PNG, WEBP.')
        if photo.size > MAX_PHOTO_SIZE:
            raise forms.ValidationError('La photo ne doit pas dépasser 2 Mo.')
        width, height = photo.image.size
        if width * height > MAX_PHOTO_PIXELS:
            raise forms.ValidationError("L'image est trop grande (25 mégapixels maximum).")
        try:
            return strip_image_metadata(photo)
        except (OSError, ValueError, Image.DecompressionBombError):
            raise forms.ValidationError("Cette image n'a pas pu être lue.")
