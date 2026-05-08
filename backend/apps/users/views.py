from datetime import date

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.utils import extend_schema

from .models import XP_PER_LOGIN_BONUS, CHARACTER_PROFILES
from .serializers import RegisterSerializer, UserSerializer, LoginBonusSerializer


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/ — Create a new user account."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        summary='Registrar novo usuário',
        description='Cria uma conta com email, senha e escolha de personagem anime.',
    )
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'message': 'Conta criada com sucesso!',
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MeView(APIView):
    """GET /api/auth/me/ — Get the authenticated user's profile."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Perfil do usuário autenticado',
        responses={200: UserSerializer},
    )
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class CharactersView(APIView):
    """GET /api/auth/characters/ — List all available characters."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(summary='Listar personagens disponíveis')
    def get(self, request):
        return Response(CHARACTER_PROFILES)


class LoginBonusView(APIView):
    """POST /api/xp/bonus-login/ — Claim daily login XP bonus."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Bônus diário de login',
        description='Concede +5 XP uma vez por dia.',
        responses={200: LoginBonusSerializer},
    )
    def post(self, request):
        user = request.user
        today = date.today()

        if user.last_login_bonus == today:
            return Response(
                {'message': 'Você já coletou o bônus de login hoje!'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.last_login_bonus = today
        leveled_up = user.add_xp(XP_PER_LOGIN_BONUS)

        profile = user.character_profile
        if leveled_up:
            msg = f'{profile["avatar"]} {profile["name"]} comemora: você subiu para o nível {user.level}!'
        else:
            msg = f'{profile["avatar"]} +{XP_PER_LOGIN_BONUS} XP! Continue assim!'

        return Response({
            'xp_gained': XP_PER_LOGIN_BONUS,
            'leveled_up': leveled_up,
            'message': msg,
            'user': UserSerializer(user).data,
        })
