from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'character', 'level', 'xp', 'is_staff')
    list_filter = ('character', 'level', 'is_staff')
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Anime Finance RPG', {
            'fields': ('character', 'xp', 'level', 'last_login_bonus'),
        }),
    )
