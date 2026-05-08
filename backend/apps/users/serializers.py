from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

from .models import CHARACTER_PROFILES, Character

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for user registration."""

    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('email', 'username', 'password', 'password_confirm', 'character')

    def validate_character(self, value):
        valid_choices = [c[0] for c in Character.choices]
        if value not in valid_choices:
            raise serializers.ValidationError(
                f'Personagem inválido. Escolha entre: {", ".join(valid_choices)}'
            )
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'As senhas não conferem.'})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class UserSerializer(serializers.ModelSerializer):
    """Serializer for reading user profile data."""

    character_profile = serializers.SerializerMethodField()
    xp_progress = serializers.IntegerField(read_only=True)
    xp_progress_percent = serializers.FloatField(read_only=True)
    xp_for_next_level = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = (
            'id', 'email', 'username', 'character',
            'xp', 'level', 'xp_progress', 'xp_progress_percent',
            'xp_for_next_level', 'character_profile',
            'last_login_bonus', 'date_joined',
        )
        read_only_fields = fields

    def get_character_profile(self, obj):
        return obj.character_profile


class LoginBonusSerializer(serializers.Serializer):
    """Serializer for the login bonus response."""

    xp_gained = serializers.IntegerField()
    leveled_up = serializers.BooleanField()
    message = serializers.CharField()
