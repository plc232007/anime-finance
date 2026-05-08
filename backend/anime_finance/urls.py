"""
URL configuration for anime_finance project.
"""
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.users.views import LoginBonusView

urlpatterns = [
    path('admin/', admin.site.urls),

    # API endpoints
    path('api/auth/', include('apps.users.urls')),
    path('api/transactions/', include('apps.transactions.urls')),
    path('api/goals/', include('apps.goals.urls')),
    path('api/ai/', include('apps.ai.urls')),
    path('api/xp/bonus-login/', LoginBonusView.as_view(), name='xp-login-bonus'),

    # Swagger / OpenAPI
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]
