"""
AI service layer — wraps the Anthropic Claude API call.
Falls back gracefully if the API key is missing or the call fails.
"""
import logging
from django.conf import settings

logger = logging.getLogger(__name__)


def call_claude(system_prompt: str, user_prompt: str, max_tokens: int = 150) -> str:
    """
    Call Claude claude-haiku-3 with the given prompts.
    Returns the text content of the first message block.
    Raises RuntimeError if the call fails (caller decides on fallback).
    """
    api_key = getattr(settings, 'ANTHROPIC_API_KEY', '')
    if not api_key:
        raise RuntimeError('ANTHROPIC_API_KEY não configurado.')

    import anthropic  # lazy import so tests don't require the key

    client = anthropic.Anthropic(api_key=api_key)
    message = client.messages.create(
        model='claude-haiku-4-5',
        max_tokens=max_tokens,
        system=system_prompt,
        messages=[
            {'role': 'user', 'content': user_prompt},
        ],
    )
    return message.content[0].text.strip()
