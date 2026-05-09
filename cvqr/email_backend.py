import resend
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

class ResendEmailBackend(BaseEmailBackend):
    def send_messages(self, email_messages):
        resend.api_key = settings.RESEND_API_KEY
        count = 0
        for message in email_messages:
            try:
                html_body = f"""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background-color: #1a1a2e; padding: 20px; text-align: center;">
                        <img src="https://profilhub.onrender.com/static/image.png" 
                             alt="ProfilHub" height="60"/>
                        <h1 style="color: white; margin: 10px 0;">ProfilHub</h1>
                    </div>
                    <div style="padding: 30px; background-color: #f9f9f9;">
                        {message.body.replace(chr(10), '<br>')}
                    </div>
 
                    <div style="padding: 10px; text-align: center; color: #1976D2; font-size: 12px;">
                        © 2026 ProfilHub
                    </div>
                </div>
                """
                resend.Emails.send({
                    "from": "ProfilHub <onboarding@resend.dev>",
                    "to": message.to,
                    "subject": message.subject,
                    "html": html_body,
                })
                count += 1
            except Exception as e:
                if not self.fail_silently:
                    raise
        return count