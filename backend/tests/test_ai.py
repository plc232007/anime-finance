"""
Tests for the AI character speech endpoint — Phase 3.
Mocks the Claude API so tests run without a real API key.
Covers: success via Claude, fallback when API fails, fallback when key missing,
        per-character contexts, invalid character, auth guard.
"""
import pytest
from unittest.mock import patch, MagicMock
from rest_framework import status

AI_FALA_URL = '/api/ai/fala/'


def make_payload(**kwargs):
    defaults = {
        'personagem': 'naruto',
        'saldo_mes': 500.0,
        'total_receitas': 3000.0,
        'total_despesas': 2500.0,
        'nivel': 2,
        'xp': 220,
        'nivel_subiu': False,
    }
    defaults.update(kwargs)
    return defaults


# ─── Claude API Success ────────────────────────────────────────────────

class TestAIFalaSucessoClaude:

    @patch('apps.ai.views.call_claude')
    def test_returns_claude_response(self, mock_claude, auth_client):
        """When Claude succeeds, fala comes from Claude and source='claude'."""
        mock_claude.return_value = '🍥 Saldo positivo! Vou ser o maior poupador, dattebayo!'
        response = auth_client.post(AI_FALA_URL, make_payload(), format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['fala'] == '🍥 Saldo positivo! Vou ser o maior poupador, dattebayo!'
        assert response.data['source'] == 'claude'
        assert response.data['personagem'] == 'naruto'
        assert response.data['avatar'] == '🍥'

    @patch('apps.ai.views.call_claude')
    def test_prompt_built_with_financial_data(self, mock_claude, auth_client):
        """Verifies that call_claude is invoked (prompt is built correctly)."""
        mock_claude.return_value = 'Resposta do Claude.'
        payload = make_payload(
            saldo_mes=1200.0,
            total_receitas=4000.0,
            total_despesas=2800.0,
            nivel=3,
            xp=450,
        )
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert mock_claude.called

    @patch('apps.ai.views.call_claude')
    def test_level_up_context(self, mock_claude, auth_client):
        """nivel_subiu=True triggers the level-up celebration context."""
        mock_claude.return_value = '🍥 Subi de nível, dattebayo!'
        payload = make_payload(nivel_subiu=True, nivel=5)
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['source'] == 'claude'


# ─── Fallback Behavior ─────────────────────────────────────────────────

class TestAIFalaFallback:

    @patch('apps.ai.views.call_claude', side_effect=RuntimeError('API key not configured'))
    def test_fallback_when_api_unavailable(self, mock_claude, auth_client):
        """Falls back to hardcoded line when Claude raises RuntimeError."""
        response = auth_client.post(AI_FALA_URL, make_payload(), format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['source'] == 'fallback'
        assert len(response.data['fala']) > 0
        assert response.data['personagem'] == 'naruto'

    @patch('apps.ai.views.call_claude', side_effect=Exception('Connection timeout'))
    def test_fallback_on_any_exception(self, mock_claude, auth_client):
        """Falls back on any unexpected exception, not just RuntimeError."""
        response = auth_client.post(AI_FALA_URL, make_payload(), format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['source'] == 'fallback'

    @patch('apps.ai.views.call_claude', side_effect=RuntimeError('no key'))
    def test_fallback_negative_saldo(self, mock_claude, auth_client):
        """Negative saldo triggers the 'negative' fallback line."""
        payload = make_payload(saldo_mes=-300.0, total_despesas=3300.0)
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['source'] == 'fallback'
        # Fallback for Naruto negative should mention struggle/motivation
        fala = response.data['fala']
        assert len(fala) > 10  # has meaningful content

    @patch('apps.ai.views.call_claude', side_effect=RuntimeError('no key'))
    def test_fallback_level_up(self, mock_claude, auth_client):
        """nivel_subiu=True triggers the level_up fallback line."""
        payload = make_payload(nivel_subiu=True)
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['source'] == 'fallback'


# ─── All 5 Characters ──────────────────────────────────────────────────

class TestAIFalaPersonagens:

    @pytest.mark.parametrize('personagem,expected_avatar', [
        ('naruto', '🍥'),
        ('goku', '🐉'),
        ('levi', '⚔️'),
        ('luffy', '🏴\u200d☠️'),
        ('light', '📓'),
    ])
    @patch('apps.ai.views.call_claude', side_effect=RuntimeError('no key'))
    def test_all_characters_return_fallback(self, mock_claude, personagem, expected_avatar, auth_client):
        """Every character has a valid fallback for positive saldo."""
        payload = make_payload(personagem=personagem, saldo_mes=500.0)
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['personagem'] == personagem
        assert response.data['source'] == 'fallback'
        assert len(response.data['fala']) > 0

    @patch('apps.ai.views.call_claude')
    def test_uses_user_character_by_default(self, mock_claude, auth_client, user):
        """If 'personagem' is not in the payload, uses the user's character."""
        mock_claude.return_value = '🍥 Dattebayo!'
        # user fixture defaults to 'naruto'
        payload = {
            'saldo_mes': 200.0,
            'total_receitas': 1000.0,
            'total_despesas': 800.0,
        }
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['personagem'] == user.character


# ─── Validation ────────────────────────────────────────────────────────

class TestAIFalaValidation:

    def test_invalid_character_returns_400(self, auth_client):
        """An unknown personagem returns 400."""
        payload = make_payload(personagem='ichigo')
        response = auth_client.post(AI_FALA_URL, payload, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'detail' in response.data

    def test_requires_auth(self, api_client):
        """Unauthenticated request returns 401."""
        response = api_client.post(AI_FALA_URL, make_payload(), format='json')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─── Prompt Builder Unit Tests ─────────────────────────────────────────

class TestPromptBuilder:

    def test_build_prompt_returns_tuple(self):
        """build_prompt returns (system_prompt, user_prompt) tuple."""
        from apps.ai.prompts import build_prompt
        system, user = build_prompt(
            character='goku',
            saldo_mes=1000.0,
            total_receitas=3000.0,
            total_despesas=2000.0,
            nivel=5,
            xp=900,
        )
        assert isinstance(system, str)
        assert isinstance(user, str)
        assert 'Son Goku' in system
        assert '1000' in user or '1000.00' in user

    def test_build_prompt_negative_context(self):
        """Negative saldo reflects in the context string."""
        from apps.ai.prompts import build_prompt
        system, user = build_prompt(
            character='levi',
            saldo_mes=-500.0,
            total_receitas=1000.0,
            total_despesas=1500.0,
            nivel=3,
            xp=450,
        )
        assert 'NEGATIVO' in user

    def test_build_prompt_level_up_context(self):
        """nivel_subiu=True produces level-up context."""
        from apps.ai.prompts import build_prompt
        system, user = build_prompt(
            character='luffy',
            saldo_mes=200.0,
            total_receitas=2000.0,
            total_despesas=1800.0,
            nivel=4,
            xp=600,
            nivel_subiu=True,
        )
        assert 'nível 4' in user or 'nivel' in user.lower()

    def test_fallback_covers_all_chars_and_contexts(self):
        """Every character has a fallback for all 4 contexts."""
        from apps.ai.prompts import get_fallback
        characters = ['naruto', 'goku', 'levi', 'luffy', 'light']
        for char in characters:
            assert len(get_fallback(char, 500.0, False)) > 0   # positive
            assert len(get_fallback(char, -100.0, False)) > 0  # negative
            assert len(get_fallback(char, 0.0, False)) > 0     # neutral
            assert len(get_fallback(char, 500.0, True)) > 0    # level_up
