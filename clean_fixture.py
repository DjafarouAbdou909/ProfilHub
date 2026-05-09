import json

with open('backup_data.json', 'r') as f:
    data = json.load(f)

# Modèles à exclure (créés automatiquement par les signaux)
exclure = ['profiles.profile', 'qr.qrcode']

users_only = [obj for obj in data if obj['model'] not in exclure]
reste = [obj for obj in data if obj['model'] in exclure]

with open('backup_users_only.json', 'w') as f:
    json.dump(users_only, f, indent=2)

print(f"Sans profils/QR: {len(users_only)} objets")
print(f"Profils/QR exclus: {len(reste)} objets")

# Afficher tous les modèles présents
modeles = set(obj['model'] for obj in data)
print(f"\nModèles dans le backup:")
for m in sorted(modeles):
    count = len([o for o in data if o['model'] == m])
    print(f"  {m}: {count}")