import logging

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from apps.users.models import CHARACTER_PROFILES, Character
from .prompts import build_prompt, get_fallback
from .service import call_claude

logger = logging.getLogger(__name__)


class CharacterSpeechView(APIView):
    """
    POST /api/ai/fala/

    Generates a character speech line based on the user's financial data.
    Uses the Anthropic Claude API (claude-haiku-3). Falls back to hardcoded
    lines if the API is unavailable or the key is not configured.

    Request body (all optional — uses authenticated user's data as defaults):
      - personagem: str  (naruto|goku|levi|luffy|light) — defaults to user's character
      - saldo_mes: float
      - total_receitas: float
      - total_despesas: float
      - nivel: int
      - xp: int
      - nivel_subiu: bool  (triggers level-up celebration line)

    Response:
      - fala: str          — the character speech line
      - personagem: str
      - avatar: str
      - source: 'claude' | 'fallback'
    """

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary='Gerar fala do personagem com IA',
        description=(
            'Chama a Claude API para gerar uma fala personalizada do personagem '
            'com base nos dados financeiros do mês. Retorna fallback se a API '
            'estiver indisponível.'
        ),
        request={
            'application/json': {
                'type': 'object',
                'properties': {
                    'personagem': {'type': 'string', 'enum': ['naruto', 'goku', 'levi', 'luffy', 'light']},
                    'saldo_mes': {'type': 'number'},
                    'total_receitas': {'type': 'number'},
                    'total_despesas': {'type': 'number'},
                    'nivel': {'type': 'integer'},
                    'xp': {'type': 'integer'},
                    'nivel_subiu': {'type': 'boolean'},
                },
            }
        },
        responses={
            200: {
                'type': 'object',
                'properties': {
                    'fala': {'type': 'string'},
                    'personagem': {'type': 'string'},
                    'avatar': {'type': 'string'},
                    'source': {'type': 'string'},
                },
            }
        },
    )
    def post(self, request):
        user = request.user
        data = request.data

        # Resolve character — use request body or fall back to user's character
        personagem = data.get('personagem', user.character)
        valid_chars = [c[0] for c in Character.choices]
        if personagem not in valid_chars:
            return Response(
                {'detail': f'Personagem inválido. Escolha: {", ".join(valid_chars)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Financial data — default to zeroes if not provided
        saldo_mes = float(data.get('saldo_mes', 0))
        total_receitas = float(data.get('total_receitas', 0))
        total_despesas = float(data.get('total_despesas', 0))
        nivel = int(data.get('nivel', user.level))
        xp = int(data.get('xp', user.xp))
        nivel_subiu = bool(data.get('nivel_subiu', False))

        profile = CHARACTER_PROFILES[personagem]
        system_prompt, user_prompt = build_prompt(
            character=personagem,
            saldo_mes=saldo_mes,
            total_receitas=total_receitas,
            total_despesas=total_despesas,
            nivel=nivel,
            xp=xp,
            nivel_subiu=nivel_subiu,
        )

        # Try Claude — fallback on any error
        source = 'claude'
        try:
            fala = call_claude(system_prompt, user_prompt)
        except Exception as exc:
            logger.warning(
                'Claude API unavailable for user=%s character=%s: %s',
                user.id, personagem, exc,
            )
            fala = get_fallback(personagem, saldo_mes, nivel_subiu)
            source = 'fallback'

        return Response({
            'fala': fala,
            'personagem': personagem,
            'avatar': profile['avatar'],
            'source': source,
        })
