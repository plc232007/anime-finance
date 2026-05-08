from django.urls import path
from . import views

urlpatterns = [
    path('', views.GoalListCreateView.as_view(), name='goal-list-create'),
    path('<int:pk>/', views.GoalDetailView.as_view(), name='goal-detail'),
    path('<int:pk>/complete/', views.GoalCompleteView.as_view(), name='goal-complete'),
]
