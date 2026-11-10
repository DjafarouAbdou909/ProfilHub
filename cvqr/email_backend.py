import logging

import resend
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend
from django.utils.html import urlize

logger = logging.getLogger(__name__)

HTML_TEMPLATE = """
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <div style="background-color: #1976D2; padding: 20px; text-align: center;">
        <img src="{site_url}/static/image.png" alt="ProfilHub" height="60"/>
        <h1 style="color: white; margin: 10px 0;">ProfilHub</h1>
    </div>
    <div style="padding: 30px; background-color: #f9f9f9;">
        {body}
    </div>
    <div style="padding: 10px; text-align: center; color: #888; font-size: 12px;">
        &copy; ProfilHub
    </div>
</div>
"""


def render_html(text):
    """Turn a plain-text body into safe HTML (escaped, clickable links)."""
    body = urlize(text, autoescape=True).replace('\n', '<br>')
    return HTML_TEMPLATE.format(site_url=settings.SITE_URL, body=body)


class ResendEmailBackend(BaseEmailBackend):
    def send_messages(self, email_messages):
        if not email_messages:
            return 0
        resend.api_key = settings.RESEND_API_KEY
        count = 0
        for message in email_messages:
            recipients = message.recipients()
            if not recipients:
                continue
            params = {
                'from': message.from_email or settings.DEFAULT_FROM_EMAIL,
                'to': message.to,
                'subject': message.subject,
                'text': message.body,
                'html': render_html(message.body),
            }
            if message.cc:
                params['cc'] = message.cc
            if message.bcc:
                params['bcc'] = message.bcc
            try:
                resend.Emails.send(params)
                count += 1
            except Exception:
                logger.exception('Failed to send email to %s', recipients)
                if not self.fail_silently:
                    raise
        return count
