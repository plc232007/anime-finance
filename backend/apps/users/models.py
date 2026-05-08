from django.contrib.auth.models import AbstractUser
from django.db import models


class Character(models.TextChoices):
    NARUTO = 'naruto', 'Naruto Uzumaki'
    GOKU = 'goku', 'Son Goku'
    LEVI = 'levi', 'Levi Ackerman'
    LUFFY = 'luffy', 'Monkey D. Luffy'
    LIGHT = 'light', 'Light Yagami'


CHARACTER_PROFILES = {
    'naruto': {
        'name': 'Naruto Uzumaki',
        'description': 'Ninja determinado de Konoha que nunca desiste. Acredita no poder do esforço e da amizade.',
        'style': 'Fala com entusiasmo, usa "dattebayo!" e referências a ramen e ser Hokage.',
        'avatar': '🍥',
    },
    'goku': {
        'name': 'Son Goku',
        'description': 'Guerreiro Saiyajin sempre em busca de ficar mais forte. Simples e direto.',
        'style': 'Fala de forma simples e animada, usa referências a treino, luta e comida.',
        'avatar': '🐉',
    },
    'levi': {
        'name': 'Levi Ackerman',
        'description': 'O soldado mais forte da humanidade. Sério, direto e disciplinado.',
        'style': 'Fala de forma seca e direta, sem rodeios. Faz referências a limpeza e disciplina.',
        'avatar': '⚔️',
    },
    'luffy': {
        'name': 'Monkey D. Luffy',
        'description': 'Capitão dos Chapéus de Palha, futuro Rei dos Piratas. Despreocupado e alegre.',
        'style': 'Fala de forma descontraída e animada, referências a ser Rei dos Piratas, carne e aventura.',
        'avatar': '🏴‍☠️',
    },
    'light': {
        'name': 'Light Yagami',
        'description': 'Gênio estrategista com senso de justiça extremo. Calculista e analítico.',
        'style': 'Fala de forma intelectual e calculista, referências a planos e estratégia.',
        'avatar': '📓',
    },
}


# XP and Level constants
XP_PER_TRANSACTION = 10
XP_PER_GOAL_COMPLETE = 100
XP_PER_LOGIN_BONUS = 5
XP_PER_LEVEL = 200
MAX_LEVEL = 50


class User(AbstractUser):
    """Custom User model with anime character, XP, and level."""

    email = models.EmailField('email', unique=True)
    character = models.CharField(
        'personagem',
        max_length=10,
        choices=Character.choices,
        default=Character.NARUTO,
    )
    xp = models.IntegerField('XP', default=0)
    level = models.IntegerField('nível', default=1)
    last_login_bonus = models.DateField('último bônus de login', null=True, blank=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        verbose_name = 'Usuário'
        verbose_name_plural = 'Usuários'

    def __str__(self):
        return f'{self.username} (Lv.{self.level} - {self.get_character_display()})'

    @property
    def character_profile(self):
        """Return the full profile dict for this user's character."""
        return CHARACTER_PROFILES.get(self.character, CHARACTER_PROFILES['naruto'])

    @property
    def xp_for_next_level(self):
        """XP needed to reach the next level."""
        return XP_PER_LEVEL

    @property
    def xp_progress(self):
        """XP progress within the current level (0 to XP_PER_LEVEL)."""
        return self.xp % XP_PER_LEVEL

    @property
    def xp_progress_percent(self):
        """XP progress as a percentage (0-100)."""
        return round((self.xp_progress / XP_PER_LEVEL) * 100, 1)

    def add_xp(self, amount):
        """Add XP and handle level ups. Returns True if leveled up."""
        if self.level >= MAX_LEVEL:
            return False

        old_level = self.level
        self.xp += amount
        self.level = min(1 + self.xp // XP_PER_LEVEL, MAX_LEVEL)
        self.save(update_fields=['xp', 'level'])
        return self.level > old_level
