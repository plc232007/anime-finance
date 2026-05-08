from django.contrib import admin
from .models import Goal


@admin.register(Goal)
class GoalAdmin(admin.ModelAdmin):
    list_display = ('name', 'user', 'target_amount', 'category', 'deadline', 'completed')
    list_filter = ('completed', 'deadline')
    search_fields = ('name', 'user__username', 'user__email')
    ordering = ('deadline',)
