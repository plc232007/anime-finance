from rest_framework import serializers
from .models import Goal


class GoalSerializer(serializers.ModelSerializer):
    """Serializer for creating / updating goals."""

    current_amount = serializers.SerializerMethodField()
    progress_percent = serializers.SerializerMethodField()
    is_achieved = serializers.SerializerMethodField()

    class Meta:
        model = Goal
        fields = (
            'id', 'name', 'target_amount', 'current_amount',
            'progress_percent', 'is_achieved', 'category',
            'deadline', 'completed', 'completed_at', 'created_at',
        )
        read_only_fields = (
            'id', 'current_amount', 'progress_percent', 'is_achieved',
            'completed', 'completed_at', 'created_at',
        )

    def get_current_amount(self, obj):
        return obj.current_amount

    def get_progress_percent(self, obj):
        return obj.progress_percent

    def get_is_achieved(self, obj):
        return obj.is_achieved

    def validate_target_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('O valor alvo deve ser maior que zero.')
        return value
