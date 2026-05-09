import json

with open('backup_users_only.json', 'r') as f:
    data = json.load(f)

ancien = 'https://cvqrcodec1.pythonanywhere.com'
nouveau = 'https://profilhub.onrender.com'

count = 0
for obj in data:
    if obj['model'] == 'qr.qrcode':
        for field, value in obj['fields'].items():
            if isinstance(value, str) and ancien in value:
                obj['fields'][field] = value.replace(ancien, nouveau)
                count += 1

with open('backup_users_only.json', 'w') as f:
    json.dump(data, f, indent=2)

print(f"{count} URLs mises à jour !")