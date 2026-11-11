"""Transactional emails: an HTML template per email plus a plain-text alternative."""
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string


def first_name(user):
    """Name used to greet a user: first name if known, otherwise the username."""
    profile = getattr(user, 'profile', None)
    name = (profile.full_name if profile else '') or user.first_name
    return name.split()[0] if name.strip() else user.username


def send_email(template, to, subject, context):
    """Render emails/<template>.txt and .html and send them. Errors propagate."""
    context = {'subject': subject, 'site_url': settings.SITE_URL, **context}
    message = EmailMultiAlternatives(
        subject=subject,
        body=render_to_string(f'emails/{template}.txt', context),
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to],
    )
    message.attach_alternative(render_to_string(f'emails/{template}.html', context), 'text/html')
    message.send()
