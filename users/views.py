from django.shortcuts import render, redirect
from django.contrib.auth import login, logout, authenticate
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .forms import InscriptionForm, ConnexionForm


def inscription(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')

    if request.method == 'POST':
        form = InscriptionForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f'Bienvenue {user.username} ! Complétez votre profil.')
            return redirect('profiles:dashboard')
    else:
        form = InscriptionForm()

    return render(request, 'users/inscription.html', {'form': form})


def connexion(request):
    if request.user.is_authenticated:
        return redirect('profiles:dashboard')

    if request.method == 'POST':
        form = ConnexionForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            next_url = request.GET.get('next', 'profiles:dashboard')
            return redirect(next_url)
        else:
            messages.error(request, 'Identifiants incorrects.')
    else:
        form = ConnexionForm()

    return render(request, 'users/connexion.html', {'form': form})


@login_required
def deconnexion(request):
    logout(request)
    messages.info(request, 'Vous avez été déconnecté.')
    return redirect('profiles:accueil')
