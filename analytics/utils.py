import ipaddress

from .models import Scan
from django.utils import timezone
from datetime import timedelta


def enregistrer_scan(request, user, source=Scan.SOURCE_DIRECT, event=''):
    ip = get_client_ip(request)
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    depuis_24h = timezone.now() - timedelta(hours=24)

    # Ne compter qu'une fois par IP toutes les 24h
    deja_compte = Scan.objects.filter(
        user=user,
        ip_address=ip,
        created_at__gte=depuis_24h,
    ).exists()

    if not deja_compte:
        Scan.objects.create(
            user=user,
            source=source,
            ip_address=ip,
            user_agent=user_agent[:500],
            event=event[:100],
        )
        return True
    return False


def get_client_ip(request):
    """Return the visitor IP, or None if no valid address is available."""
    forwarded = request.META.get('HTTP_X_FORWARDED_FOR', '')
    candidates = [forwarded.split(',')[0].strip()] if forwarded else []
    candidates.append(request.META.get('REMOTE_ADDR', ''))
    for candidate in candidates:
        try:
            return str(ipaddress.ip_address(candidate))
        except ValueError:
            continue
    return None


def get_stats(user):
    """Retourne les statistiques de scans pour un utilisateur."""
    now = timezone.now()
    scans = Scan.objects.filter(user=user)

    aujourd_hui = now.date()
    debut_semaine = now - timedelta(days=7)
    debut_mois = now - timedelta(days=30)

    total = scans.count()
    aujourd_hui_count = scans.filter(created_at__date=aujourd_hui).count()
    semaine_count = scans.filter(created_at__gte=debut_semaine).count()
    mois_count = scans.filter(created_at__gte=debut_mois).count()

    # Répartition par source
    par_source = {
        'qr': scans.filter(source=Scan.SOURCE_QR).count(),
        'direct': scans.filter(source=Scan.SOURCE_DIRECT).count(),
        'event': scans.filter(source=Scan.SOURCE_EVENT).count(),
    }

    # Derniers scans
    derniers = scans.order_by('-created_at')[:10]

    # Scans par jour sur 30 jours (pour graphique)
    scans_par_jour = []
    for i in range(29, -1, -1):
        jour = (now - timedelta(days=i)).date()
        count = scans.filter(created_at__date=jour).count()
        scans_par_jour.append({
            'date': jour.strftime('%d/%m'),
            'count': count,
        })

    return {
        'total': total,
        'aujourd_hui': aujourd_hui_count,
        'semaine': semaine_count,
        'mois': mois_count,
        'par_source': par_source,
        'derniers': derniers,
        'scans_par_jour': scans_par_jour,
    }
