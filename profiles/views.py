from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib import messages
from django.http import FileResponse, HttpResponse, Http404
from .models import Profile
from .forms import ProfileForm
from analytics.models import Scan
from analytics.utils import enregistrer_scan
from users.models import EmailVerificationToken
from notifications.utils import envoyer_notification_scan


def accueil(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')
    return render(request, 'profiles/accueil.html')


def page_publique(request, username):
    user = get_object_or_404(User, username=username)
    profile = get_object_or_404(Profile, user=user)

    if not request.user.is_authenticated or request.user != user:
        event = request.GET.get('event', '')
        source = Scan.SOURCE_QR if request.GET.get('src') == 'qr' else Scan.SOURCE_DIRECT
        if event:
            source = Scan.SOURCE_EVENT
        enregistrer_scan(request, user, source=source, event=event)
        envoyer_notification_scan(user, source=source, event=event)

    stats = {'total': Scan.objects.filter(user=user).count()}

    return render(request, 'profiles/page_publique.html', {
        'profile': profile,
        'user_profil': user,
        'stats': stats,
    })


@login_required
def dashboard(request):
    from analytics.utils import get_stats
    from notifications.models import Notification
    profile, _ = Profile.objects.get_or_create(user=request.user)
    stats = get_stats(request.user)
    notifs_non_lues = Notification.objects.filter(user=request.user, lu=False).count()
    try:
        email_verifie = request.user.email_token.verified
    except EmailVerificationToken.DoesNotExist:
        email_verifie = False
    return render(request, 'profiles/dashboard.html', {
        'profile': profile,
        'stats': stats,
        'notifs_non_lues': notifs_non_lues,
        'email_verifie': email_verifie,
    })


@login_required
def modifier_profil(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)
    if request.method == 'POST':
        form = ProfileForm(request.POST, request.FILES, instance=profile)
        if form.is_valid():
            instance = form.save(commit=False)
            # Si pas de nouveau fichier uploadé, garder l'ancien
            if not request.FILES.get('photo'):
                instance.photo = profile.photo
            if not request.FILES.get('cv'):
                instance.cv = profile.cv
            instance.save()
            messages.success(request, 'Profil mis à jour avec succès !')
            return redirect('profiles:dashboard')
        else:
            messages.error(request, 'Veuillez corriger les erreurs ci-dessous.')
    else:
        form = ProfileForm(instance=profile)
    return render(request, 'profiles/modifier_profil.html', {'form': form, 'profile': profile})

import cloudinary
from django.shortcuts import redirect
from django.conf import settings

def telecharger_cv(request, username):
    user = get_object_or_404(User, username=username)
    profile = get_object_or_404(Profile, user=user)
    if not profile.cv:
        raise Http404("Aucun CV disponible.")
    
    cv_url = str(profile.cv)
    if not cv_url.startswith('http'):
        raise Http404("CV non disponible.")

    # Générer URL signée
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_STORAGE['CLOUD_NAME'],
        api_key=settings.CLOUDINARY_STORAGE['API_KEY'],
        api_secret=settings.CLOUDINARY_STORAGE['API_SECRET']
    )
    
    # Extraire le public_id
    public_id = cv_url.split('/upload/')[-1].split('.')[0]
    
    signed_url = cloudinary.utils.cloudinary_url(
        public_id,
        resource_type='raw',
        sign_url=True,
        attachment=True
    )[0]
    
    return redirect(signed_url)

import cloudinary.uploader

def modifier_profil(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)
    old_photo = str(profile.photo) if profile.photo else None
    old_cv = str(profile.cv) if profile.cv else None

    if request.method == 'POST':
        form = ProfileForm(request.POST, request.FILES, instance=profile)
        if form.is_valid():
            instance = form.save(commit=False)

            # Upload photo sur Cloudinary
            if request.FILES.get('photo'):
                result = cloudinary.uploader.upload(
                    request.FILES['photo'],
                    public_id=f"profiles/{request.user.username}/avatar",
                    overwrite=True,
                    access_mode='public'
                )
                instance.photo = result['secure_url']
            else:
                instance.photo = old_photo

            # Upload CV sur Cloudinary
            if request.FILES.get('cv'):
                result_cv = cloudinary.uploader.upload(
                    request.FILES['cv'],
                    public_id=f"profiles/{request.user.username}/cv.pdf",
                    overwrite=True,
                    resource_type='raw',
                    access_mode='public'
                )
                instance.cv = result_cv['secure_url']
            else:
                instance.cv = old_cv

            instance.save()
            messages.success(request, 'Profil mis à jour avec succès !')
            return redirect('profiles:dashboard')
        else:
            messages.error(request, 'Veuillez corriger les erreurs ci-dessous.')
    else:
        form = ProfileForm(instance=profile)
    return render(request, 'profiles/modifier_profil.html', {'form': form, 'profile': profile})

def telecharger_vcard(request, username):
    user = get_object_or_404(User, username=username)
    profile = get_object_or_404(Profile, user=user)
    nom_parts = profile.get_display_name().split(' ', 1)
    prenom = nom_parts[0]
    nom = nom_parts[1] if len(nom_parts) > 1 else ''
    lines = [
        'BEGIN:VCARD', 'VERSION:3.0',
        f'FN:{profile.get_display_name()}',
        f'N:{nom};{prenom};;;',
    ]
    if profile.poste:
        lines.append(f'TITLE:{profile.poste}')
    if profile.email_contact:
        lines.append(f'EMAIL:{profile.email_contact}')
    if profile.localisation:
        lines.append(f'ADR:;;;{profile.localisation};;;;')
    if profile.linkedin:
        lines.append(f'URL;type=LinkedIn:{profile.linkedin}')
    if profile.github:
        lines.append(f'URL;type=GitHub:{profile.github}')
    if profile.portfolio:
        lines.append(f'URL;type=Portfolio:{profile.portfolio}')
    lines.append(f'URL:{request.build_absolute_uri(f"/u/{username}/")}')
    lines.append('END:VCARD')
    vcf = '\r\n'.join(lines) + '\r\n'
    response = HttpResponse(vcf, content_type='text/vcard; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="{username}.vcf"'
    return response