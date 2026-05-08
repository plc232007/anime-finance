from django.db import models
from django.conf import settings
from django.db.models import Sum, Q

from apps.transactions.models import TransactionType


class Goal(models.Model):
    """A financial goal with automatic progress tracking."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='goals',
    )
    name = models.CharField('nome', max_length=200)
    target_amount = models.DecimalField('valor alvo', max_digits=12, decimal_places=2)
    category = models.CharField('categoria', max_length=20, blank=True, default='')
    deadline = models.DateField('prazo')
    completed = models.BooleanField('concluída', default=False)
    completed_at = models.DateTimeField('concluída em', null=True, blank=True)
    created_at = models.DateTimeField('criado em', auto_now_add=True)

    class Meta:
        verbose_name = 'Meta'
        verbose_name_plural = 'Metas'
        ordering = ['deadline', '-created_at']

    def __str__(self):
        return f'{self.name} (R$ {self.target_amount}) — {self.user.username}'

    @property
    def current_amount(self):
        """
        Calculate goal progress automatically from transactions.
        For savings goals: sum of receitas in the goal's category (or all if no category).
        """
        from apps.transactions.models import Transaction
        qs = Transaction.objects.filter(
            user=self.user,
            type=TransactionType.RECEITA,
            date__lte=self.deadline,
        )
        if self.category:
            qs = qs.filter(category=self.category)
        total = qs.aggregate(total=Sum('amount'))['total'] or 0
        return total

    @property
    def progress_percent(self):
        """Goal completion percentage (capped at 100)."""
        if self.target_amount <= 0:
            return 0
        pct = (self.current_amount / self.target_amount) * 100
        return round(min(float(pct), 100.0), 1)

    @property
    def is_achieved(self):
        """True if current_amount >= target_amount."""
        return self.current_amount >= self.target_amount
