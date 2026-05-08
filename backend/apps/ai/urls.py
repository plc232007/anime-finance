from django.urls import path
from . import views

urlpatterns = [
    path('fala/', views.CharacterSpeechView.as_view(), name='ai-fala'),
]
