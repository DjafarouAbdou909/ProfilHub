import ipaddress
import re
from datetime import timedelta

from django.conf import settings
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.utils import timezone

from .models import Scan

# Event labels end up in notification emails and QR links: a short slug only.
EVENT_RE = re.compile(r'[\w -]{1,40}')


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
    """Return the visitor IP, or None if no valid address is available.

    X-Forwarded-For is never trusted: Render appends to it without clearing
    client-supplied values. Instead, read the header named by
    CLIENT_IP_HEADER, which the edge proxy (Cloudflare in front of Render)
    always overwrites, and fall back to REMOTE_ADDR.
    """
    candidates = []
    header = settings.CLIENT_IP_HEADER
    if header:
        meta_key = 'HTTP_' + header.upper().replace('-', '_')
        candidates.append(request.META.get(meta_key, ''))
    candidates.append(request.META.get('REMOTE_ADDR', ''))
    for candidate in candidates:
        try:
            return str(ipaddress.ip_address(candidate.strip()))
        except ValueError:
            continue
    return None


def daily_counts(queryset, field, days):
    """Return [{'date': 'dd/mm', 'count': n}] for the last `days` local days."""
    today = timezone.localdate()
    start = today - timedelta(days=days - 1)
    rows = (
        queryset.filter(**{f'{field}__date__gte': start})
        .annotate(jour=TruncDate(field))
        .values('jour')
        .annotate(count=Count('id'))
    )
    counts = {row['jour']: row['count'] for row in rows}
    return [
        {'date': jour.strftime('%d/%m'), 'count': counts.get(jour, 0)}
        for jour in (start + timedelta(days=i) for i in range(days))
    ]


def get_stats(user):
    """Retourne les statistiques de scans pour un utilisateur."""
    now = timezone.now()
    scans = Scan.objects.filter(user=user)

    totals = scans.aggregate(
        total=Count('id'),
        aujourd_hui=Count('id', filter=Q(created_at__date=timezone.localdate())),
        semaine=Count('id', filter=Q(created_at__gte=now - timedelta(days=7))),
        mois=Count('id', filter=Q(created_at__gte=now - timedelta(days=30))),
        qr=Count('id', filter=Q(source=Scan.SOURCE_QR)),
        direct=Count('id', filter=Q(source=Scan.SOURCE_DIRECT)),
        event=Count('id', filter=Q(source=Scan.SOURCE_EVENT)),
    )

    return {
        'total': totals['total'],
        'aujourd_hui': totals['aujourd_hui'],
        'semaine': totals['semaine'],
        'mois': totals['mois'],
        'par_source': {
            'qr': totals['qr'],
            'direct': totals['direct'],
            'event': totals['event'],
        },
        'derniers': scans.order_by('-created_at')[:10],
        'scans_par_jour': daily_counts(scans, 'created_at', 30),
        'qr_par_jour': daily_counts(scans.filter(source=Scan.SOURCE_QR), 'created_at', 30),
        'event_par_jour': daily_counts(scans.filter(source=Scan.SOURCE_EVENT), 'created_at', 30),
    }
