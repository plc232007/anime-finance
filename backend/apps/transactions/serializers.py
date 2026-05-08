from rest_framework import serializers
from .models import Transaction, Category, TransactionType


class TransactionSerializer(serializers.ModelSerializer):
    """Full serializer for creating / updating transactions."""

    type_display = serializers.CharField(source='get_type_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = Transaction
        fields = (
            'id', 'type', 'type_display', 'amount', 'category',
            'category_display', 'description', 'date', 'created_at',
        )
        read_only_fields = ('id', 'created_at', 'type_display', 'category_display')

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('O valor deve ser maior que zero.')
        return value

    def validate_type(self, value):
        valid = [t[0] for t in TransactionType.choices]
        if value not in valid:
            raise serializers.ValidationError(
                f'Tipo inválido. Use: {", ".join(valid)}'
            )
        return value

    def validate_category(self, value):
        valid = [c[0] for c in Category.choices]
        if value not in valid:
            raise serializers.ValidationError(
                f'Categoria inválida. Use: {", ".join(valid)}'
            )
        return value


class CategorySummarySerializer(serializers.Serializer):
    """Summary of amount per category."""
    category = serializers.CharField()
    category_display = serializers.CharField()
    total = serializers.DecimalField(max_digits=12, decimal_places=2)


class MonthlySummarySerializer(serializers.Serializer):
    """Monthly financial summary returned by /summary/ endpoint."""
    month = serializers.IntegerField()
    year = serializers.IntegerField()
    total_receitas = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_despesas = serializers.DecimalField(max_digits=12, decimal_places=2)
    saldo = serializers.DecimalField(max_digits=12, decimal_places=2)
    by_category = CategorySummarySerializer(many=True)
    xp_gained = serializers.IntegerField(required=False)
    leveled_up = serializers.BooleanField(required=False)
