#!/bin/bash
# ============================================
# Script de démarrage rapide — CVnumerique
# ============================================
set -e

echo "📦 Installation des dépendances..."
pip install -r requirements.txt

echo "🗄️  Application des migrations..."
python manage.py makemigrations users profiles
python manage.py migrate

echo "👤 Création du superutilisateur admin..."
echo "from django.contrib.auth.models import User; User.objects.filter(username='admin').exists() or User.objects.create_superuser('admin', 'admin@example.com', 'admin123')" | python manage.py shell

echo "📁 Collecte des fichiers statiques..."
python manage.py collectstatic --noinput 2>/dev/null || true

echo ""
echo "✅ Prêt ! Lancez le serveur avec :"
echo "   python manage.py runserver"
echo ""
echo "🌐 Accès :"
echo "   Site    : http://127.0.0.1:8000"
echo "   Admin   : http://127.0.0.1:8000/admin  (admin / admin123)"
echo ""
