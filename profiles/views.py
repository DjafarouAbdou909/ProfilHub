from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib import messages
from django.http import FileResponse, Http404
from .models import Profile
from .forms import ProfileForm


def accueil(request):
    """Page d'accueil publique."""
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')
    return render(request, 'profiles/accueil.html')


def page_publique(request, username):
    """Page publique d'un utilisateur, accessible sans connexion."""
    user = get_object_or_404(User, username=username)
    profile = get_object_or_404(Profile, user=user)
    return render(request, 'profiles/page_publique.html', {
        'profile': profile,
        'user_profil': user,
    })


@login_required
def dashboard(request):
    """Dashboard privé de l'utilisateur connecté."""
    profile, _ = Profile.objects.get_or_create(user=request.user)
    return render(request, 'profiles/dashboard.html', {'profile': profile})


@login_required
def modifier_profil(request):
    """Vue pour modifier son profil."""
    profile, _ = Profile.objects.get_or_create(user=request.user)

    if request.method == 'POST':
        form = ProfileForm(request.POST, request.FILES, instance=profile)
        if form.is_valid():
            form.save()
            messages.success(request, 'Profil mis à jour avec succès !')
            return redirect('profiles:dashboard')
        else:
            messages.error(request, 'Veuillez corriger les erreurs ci-dessous.')
    else:
        form = ProfileForm(instance=profile)

    return render(request, 'profiles/modifier_profil.html', {
        'form': form,
        'profile': profile,
    })


@login_required
def telecharger_cv(request, username):
    """Permet le téléchargement du CV (uniquement propriétaire ou page publique)."""
    user = get_object_or_404(User, username=username)
    profile = get_object_or_404(Profile, user=user)

    if not profile.cv:
        raise Http404("Aucun CV disponible.")

    return FileResponse(
        profile.cv.open('rb'),
        as_attachment=True,
        filename=f'cv-{username}.pdf',
        content_type='application/pdf',
    )
