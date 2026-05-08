from django.urls import path
from . import views

urlpatterns = [
    path('', views.TransactionListCreateView.as_view(), name='transaction-list-create'),
    path('summary/', views.TransactionSummaryView.as_view(), name='transaction-summary'),
    path('categories/', views.CategoriesView.as_view(), name='transaction-categories'),
    path('<int:pk>/', views.TransactionDetailView.as_view(), name='transaction-detail'),
]
