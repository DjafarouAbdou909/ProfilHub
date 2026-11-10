from django.db import migrations
from django.db.models import F
from django.db.models.functions import Lower


def unpublish_account_emails(apps, schema_editor):
    """Clear contact emails that were auto-copied from the account email.

    The value was filled in by the system at sign-up, not chosen by the
    user, and exposed the login address publicly. No data is lost: it is
    still the account email and users can publish it again.
    """
    Profile = apps.get_model('profiles', 'Profile')
    ids = list(
        Profile.objects.annotate(contact=Lower('email_contact'), account=Lower('user__email'))
        .filter(contact=F('account'))
        .exclude(email_contact='')
        .values_list('pk', flat=True)
    )
    Profile.objects.filter(pk__in=ids).update(email_contact='')


class Migration(migrations.Migration):

    dependencies = [
        ('profiles', '0005_store_media_urls'),
    ]

    operations = [
        migrations.RunPython(unpublish_account_emails, migrations.RunPython.noop),
    ]
