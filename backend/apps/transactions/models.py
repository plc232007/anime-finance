from django.db import models
from django.conf import settings


class TransactionType(models.TextChoices):
    RECEITA = 'receita', 'Receita'
    DESPESA = 'despesa', 'Despesa'


class Category(models.TextChoices):
    ALIMENTACAO = 'alimentacao', 'Alimentação'
    TRANSPORTE = 'transporte', 'Transporte'
    LAZER = 'lazer', 'Lazer'
    SAUDE = 'saude', 'Saúde'
    EDUCACAO = 'educacao', 'Educação'
    SALARIO = 'salario', 'Salário'
    FREELAS = 'freelas', 'Freelas'
    OUTROS = 'outros', 'Outros'


class Transaction(models.Model):
    """A financial transaction (income or expense) for a user."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='transactions',
    )
    type = models.CharField(
        'tipo',
        max_length=10,
        choices=TransactionType.choices,
    )
    amount = models.DecimalField('valor', max_digits=12, decimal_places=2)
    category = models.CharField(
        'categoria',
        max_length=20,
        choices=Category.choices,
        default=Category.OUTROS,
    )
    description = models.TextField('descrição', blank=True, default='')
    date = models.DateField('data')
    created_at = models.DateTimeField('criado em', auto_now_add=True)

    class Meta:
        verbose_name = 'Transação'
        verbose_name_plural = 'Transações'
        ordering = ['-date', '-created_at']

    def __str__(self):
        return (
            f'{self.get_type_display()} | {self.get_category_display()} | '
            f'R$ {self.amount} | {self.date}'
        )
