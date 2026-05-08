"""
ASGI config for anime_finance project.
"""
import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'anime_finance.settings')
application = get_asgi_application()
