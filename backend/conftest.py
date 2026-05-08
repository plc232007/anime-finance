"""
conftest.py — shared pytest fixtures for the entire test suite.
"""
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model


@pytest.fixture
def api_client():
    """Unauthenticated DRF test client."""
    return APIClient()


@pytest.fixture
def create_user(db):
    """Factory fixture to create users."""
    User = get_user_model()

    def _create_user(**kwargs):
        defaults = {
            'email': 'test@anime.finance',
            'username': 'testuser',
            'password': 'TestPass123!',
            'character': 'naruto',
        }
        defaults.update(kwargs)
        password = defaults.pop('password')
        user = User(**defaults)
        user.set_password(password)
        user.save()
        return user
    return _create_user


@pytest.fixture
def user(create_user):
    """A default test user."""
    return create_user()


@pytest.fixture
def auth_client(api_client, user):
    """Authenticated DRF test client."""
    api_client.force_authenticate(user=user)
    return api_client
