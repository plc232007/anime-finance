"""
WSGI config for anime_finance project.
"""
import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'anime_finance.settings')
application = get_wsgi_application()
