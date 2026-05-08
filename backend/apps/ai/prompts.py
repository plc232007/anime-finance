"""
Prompt builder for the Claude AI character speech system.
Each character has a distinct personality and speech style.
"""

from apps.users.models import CHARACTER_PROFILES


# Fallback lines when Claude API is unavailable
FALLBACK_LINES = {
    'naruto': {
        'positive': '🍥 Acredite! Com esse saldo positivo, vou ser o maior poupador, dattebayo!',
        'negative': '🍥 Ugh... preciso treinar minhas finanças mais, dattebayo! Mas não vou desistir!',
        'neutral': '🍥 Continua assim! Cada ryo poupado me deixa mais perto de ser Hokage, dattebayo!',
        'level_up': '🍥 ISSO! Subi de nível! Minha determinação financeira não tem limites, dattebayo!',
    },
    'goku': {
        'positive': '🐉 Boa! Com esse saldo, sinto que posso ficar mais forte ainda! Vamos treinar as finanças!',
        'negative': '🐉 Hmm... esse mês foi difícil, mas um Saiyajin nunca para de crescer! Bora na próxima!',
        'neutral': '🐉 Tá indo bem! Assim como meus treinos, as finanças melhoram aos poucos!',
        'level_up': '🐉 KAAAAA-MEEE! Subi de nível! Sinto meu poder financeiro aumentar!',
    },
    'levi': {
        'positive': '⚔️ Saldo positivo. Bom trabalho. Não relaxe.',
        'negative': '⚔️ Gastos excessivos. Corte o supérfluo. Discipline-se.',
        'neutral': '⚔️ Resultado mediano. Pode fazer melhor. Foco.',
        'level_up': '⚔️ Subiu de nível. Continue assim. Sem complacência.',
    },
    'luffy': {
        'positive': '🏴‍☠️ SHISHISHI! Temos dinheiro! Isso é melhor que carne! Bora pra aventura!',
        'negative': '🏴‍☠️ Opa... gastei demais no jantar? Não importa! Reis dos Piratas não desistem!',
        'neutral': '🏴‍☠️ Tá tudo bem! Enquanto tiver dinheiro pra carne, tô feliz!',
        'level_up': '🏴‍☠️ Subi de nível! SHISHISHI! Cada dia mais perto de ser o melhor poupador do mundo!',
    },
    'light': {
        'positive': '📓 Exatamente como planejei. Saldo positivo. Este é o resultado de uma mente superior.',
        'negative': '📓 Hmm. Os números divergem do plano. Precisarei recalcular minha estratégia financeira.',
        'neutral': '📓 Os dados indicam progresso estável. Continuarei otimizando a equação.',
        'level_up': '📓 Level up. Previsível. Meus cálculos nunca falham. Justiça financeira prevalece.',
    },
}


def build_prompt(
    character: str,
    saldo_mes: float,
    total_receitas: float,
    total_despesas: float,
    nivel: int,
    xp: int,
    nivel_subiu: bool = False,
) -> str:
    """
    Build a dynamic system + user prompt for the given character and financial context.
    The prompt instructs Claude to respond AS the character in Brazilian Portuguese.
    """
    profile = CHARACTER_PROFILES.get(character, CHARACTER_PROFILES['naruto'])
    name = profile['name']
    description = profile['description']
    style = profile['style']
    avatar = profile['avatar']

    # Determine financial context
    if nivel_subiu:
        context = f'O usuário acabou de subir para o nível {nivel}! É um momento de celebração dupla!'
    elif saldo_mes > 0:
        context = f'O saldo do mês é POSITIVO (R$ {saldo_mes:.2f}). Comemore e incentive!'
    elif saldo_mes < 0:
        context = f'O saldo do mês é NEGATIVO (R$ {saldo_mes:.2f}). Alerte com sabedoria e encoraje melhora.'
    else:
        context = 'O saldo do mês está zerado. Incentive equilíbrio e planejamento.'

    system_prompt = f"""Você é {name} do anime. {description}

Estilo de fala: {style}

REGRAS OBRIGATÓRIAS:
- Responda APENAS como {name}, nunca quebre o personagem
- Use EXATAMENTE o estilo de fala descrito
- Responda em português brasileiro
- Máximo de 3 frases curtas e diretas
- Não use markdown, listas ou formatação especial
- Inclua o avatar {avatar} no início da resposta
- Seja fiel ao contexto financeiro apresentado"""

    user_prompt = f"""Contexto financeiro do usuário este mês:
- Total de receitas: R$ {total_receitas:.2f}
- Total de despesas: R$ {total_despesas:.2f}
- Saldo líquido: R$ {saldo_mes:.2f}
- Nível atual: {nivel}
- XP total: {xp}

Situação: {context}

Responda como {name} comentando sobre essa situação financeira."""

    return system_prompt, user_prompt


def get_fallback(character: str, saldo_mes: float, nivel_subiu: bool) -> str:
    """Return a hardcoded fallback line when Claude API is unavailable."""
    lines = FALLBACK_LINES.get(character, FALLBACK_LINES['naruto'])
    if nivel_subiu:
        return lines['level_up']
    elif saldo_mes > 0:
        return lines['positive']
    elif saldo_mes < 0:
        return lines['negative']
    else:
        return lines['neutral']
