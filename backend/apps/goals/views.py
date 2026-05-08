from django.utils import timezone

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from .models import Goal
from .serializers import GoalSerializer
from apps.users.models import XP_PER_GOAL_COMPLETE


class GoalListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/goals/ — List user goals
    POST /api/goals/ — Create a new goal
    """

    serializer_class = GoalSerializer
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(summary='Listar metas')
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(summary='Criar meta')
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def get_queryset(self):
        return Goal.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class GoalDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/goals/{id}/ — Get a single goal
    PUT    /api/goals/{id}/ — Update a goal
    PATCH  /api/goals/{id}/ — Partial update
    DELETE /api/goals/{id}/ — Delete a goal
    """

    serializer_class = GoalSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Goal.objects.filter(user=self.request.user)

    @extend_schema(summary='Detalhar meta')
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(summary='Atualizar meta')
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(summary='Atualização parcial de meta')
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @extend_schema(summary='Deletar meta')
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class GoalCompleteView(APIView):
    """
    POST /api/goals/{id}/complete/ — Mark a goal as completed and award +100 XP.
    Called manually or triggered when progress reaches 100%.
    """

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Concluir meta (+100 XP)',
        description='Marca a meta como concluída e concede +100 XP ao usuário.',
    )
    def post(self, request, pk):
        try:
            goal = Goal.objects.get(pk=pk, user=request.user)
        except Goal.DoesNotExist:
            return Response(
                {'detail': 'Meta não encontrada.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if goal.completed:
            return Response(
                {'detail': 'Esta meta já foi concluída.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        goal.completed = True
        goal.completed_at = timezone.now()
        goal.save()

        user = request.user
        leveled_up = user.add_xp(XP_PER_GOAL_COMPLETE)

        profile = user.character_profile
        if leveled_up:
            msg = (
                f'{profile["avatar"]} {profile["name"]} comemora: '
                f'Meta concluída e você subiu para o nível {user.level}! '
                f'+{XP_PER_GOAL_COMPLETE} XP!'
            )
        else:
            msg = (
                f'{profile["avatar"]} {profile["name"]}: '
                f'Meta "{goal.name}" concluída! +{XP_PER_GOAL_COMPLETE} XP!'
            )

        user.refresh_from_db()
        return Response({
            'message': msg,
            'leveled_up': leveled_up,
            'xp_gained': XP_PER_GOAL_COMPLETE,
            'xp': user.xp,
            'level': user.level,
            'goal': GoalSerializer(goal).data,
        })
