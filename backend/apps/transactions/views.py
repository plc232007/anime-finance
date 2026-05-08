from datetime import date

from django.db.models import Sum, Q
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, OpenApiParameter
from drf_spectacular.types import OpenApiTypes

from .models import Transaction, Category, TransactionType
from .serializers import TransactionSerializer, MonthlySummarySerializer
from apps.users.models import XP_PER_TRANSACTION


class TransactionListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/transactions/ — List user transactions (filter by month, year, type, category)
    POST /api/transactions/ — Create a new transaction (+10 XP)
    """

    serializer_class = TransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Listar transações',
        parameters=[
            OpenApiParameter('month', OpenApiTypes.INT, description='Mês (1-12)'),
            OpenApiParameter('year', OpenApiTypes.INT, description='Ano'),
            OpenApiParameter('type', OpenApiTypes.STR, description='receita ou despesa'),
            OpenApiParameter('category', OpenApiTypes.STR, description='Categoria'),
        ],
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(summary='Criar transação (+10 XP)')
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def get_queryset(self):
        qs = Transaction.objects.filter(user=self.request.user)
        params = self.request.query_params

        month = params.get('month')
        year = params.get('year')
        t_type = params.get('type')
        category = params.get('category')

        if month:
            qs = qs.filter(date__month=month)
        if year:
            qs = qs.filter(date__year=year)
        if t_type:
            qs = qs.filter(type=t_type)
        if category:
            qs = qs.filter(category=category)

        return qs

    def perform_create(self, serializer):
        transaction = serializer.save(user=self.request.user)
        # Award XP for creating a transaction
        self.request.user.add_xp(XP_PER_TRANSACTION)
        return transaction

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)

        user = request.user
        user.refresh_from_db()

        return Response(
            {
                'transaction': serializer.data,
                'xp_gained': XP_PER_TRANSACTION,
                'xp': user.xp,
                'level': user.level,
                'message': f'+{XP_PER_TRANSACTION} XP por registrar uma transação!',
            },
            status=status.HTTP_201_CREATED,
        )


class TransactionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/transactions/{id}/ — Get a single transaction
    PUT    /api/transactions/{id}/ — Update a transaction
    PATCH  /api/transactions/{id}/ — Partial update
    DELETE /api/transactions/{id}/ — Delete a transaction
    """

    serializer_class = TransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Transaction.objects.filter(user=self.request.user)

    @extend_schema(summary='Detalhar transação')
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(summary='Atualizar transação')
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(summary='Atualização parcial de transação')
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @extend_schema(summary='Deletar transação')
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class TransactionSummaryView(APIView):
    """
    GET /api/transactions/summary/ — Monthly financial summary.
    Query params: month (default: current), year (default: current)
    """

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Resumo financeiro mensal',
        parameters=[
            OpenApiParameter('month', OpenApiTypes.INT, description='Mês (1-12)'),
            OpenApiParameter('year', OpenApiTypes.INT, description='Ano'),
        ],
        responses={200: MonthlySummarySerializer},
    )
    def get(self, request):
        today = date.today()
        month = int(request.query_params.get('month', today.month))
        year = int(request.query_params.get('year', today.year))

        qs = Transaction.objects.filter(
            user=request.user,
            date__month=month,
            date__year=year,
        )

        total_receitas = (
            qs.filter(type=TransactionType.RECEITA)
            .aggregate(total=Sum('amount'))['total'] or 0
        )
        total_despesas = (
            qs.filter(type=TransactionType.DESPESA)
            .aggregate(total=Sum('amount'))['total'] or 0
        )
        saldo = total_receitas - total_despesas

        # Per-category breakdown (all types)
        category_map = dict(Category.choices)
        by_category = []
        for cat_key, cat_label in Category.choices:
            cat_total = (
                qs.filter(category=cat_key)
                .aggregate(total=Sum('amount'))['total'] or 0
            )
            if cat_total > 0:
                by_category.append({
                    'category': cat_key,
                    'category_display': cat_label,
                    'total': cat_total,
                })

        return Response({
            'month': month,
            'year': year,
            'total_receitas': total_receitas,
            'total_despesas': total_despesas,
            'saldo': saldo,
            'by_category': by_category,
        })


class CategoriesView(APIView):
    """GET /api/transactions/categories/ — List available categories."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(summary='Listar categorias disponíveis')
    def get(self, request):
        return Response([
            {'key': key, 'label': label}
            for key, label in Category.choices
        ])
