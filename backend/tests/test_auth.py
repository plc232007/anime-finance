"""
Tests for authentication — Phase 1.
Covers: registration, login (JWT), token refresh, /me endpoint, login bonus.
"""
import pytest
from datetime import date
from django.contrib.auth import get_user_model
from rest_framework import status

User = get_user_model()

REGISTER_URL = '/api/auth/register/'
LOGIN_URL = '/api/auth/login/'
REFRESH_URL = '/api/auth/refresh/'
ME_URL = '/api/auth/me/'
CHARACTERS_URL = '/api/auth/characters/'
LOGIN_BONUS_URL = '/api/xp/bonus-login/'


# ─── Registration ──────────────────────────────────────────────────────

class TestRegistration:

    def test_register_success(self, api_client, db):
        """Successful registration creates user and returns 201."""
        data = {
            'email': 'naruto@konoha.com',
            'username': 'naruto_uzumaki',
            'password': 'RasenganX99!',
            'password_confirm': 'RasenganX99!',
            'character': 'naruto',
        }
        response = api_client.post(REGISTER_URL, data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['message'] == 'Conta criada com sucesso!'
        assert response.data['user']['email'] == 'naruto@konoha.com'
        assert response.data['user']['character'] == 'naruto'
        assert response.data['user']['level'] == 1
        assert response.data['user']['xp'] == 0

    def test_register_password_mismatch(self, api_client, db):
        """Mismatched passwords return 400."""
        data = {
            'email': 'goku@capsule.com',
            'username': 'goku',
            'password': 'KamehamehaX1!',
            'password_confirm': 'WrongPassword!',
            'character': 'goku',
        }
        response = api_client.post(REGISTER_URL, data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'password_confirm' in response.data

    def test_register_invalid_character(self, api_client, db):
        """Invalid character choice returns 400."""
        data = {
            'email': 'vegeta@capsule.com',
            'username': 'vegeta',
            'password': 'PrinceX999!',
            'password_confirm': 'PrinceX999!',
            'character': 'vegeta',
        }
        response = api_client.post(REGISTER_URL, data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_duplicate_email(self, api_client, user):
        """Duplicate email returns 400."""
        data = {
            'email': user.email,
            'username': 'another_user',
            'password': 'AnotherPass1!',
            'password_confirm': 'AnotherPass1!',
            'character': 'goku',
        }
        response = api_client.post(REGISTER_URL, data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_weak_password(self, api_client, db):
        """Weak password returns 400."""
        data = {
            'email': 'weak@test.com',
            'username': 'weakuser',
            'password': '123',
            'password_confirm': '123',
            'character': 'levi',
        }
        response = api_client.post(REGISTER_URL, data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST


# ─── Login (JWT) ───────────────────────────────────────────────────────

class TestLogin:

    def test_login_success(self, api_client, user):
        """Valid credentials return access and refresh tokens."""
        data = {'email': user.email, 'password': 'TestPass123!'}
        response = api_client.post(LOGIN_URL, data, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data

    def test_login_wrong_password(self, api_client, user):
        """Wrong password returns 401."""
        data = {'email': user.email, 'password': 'WrongPassword!'}
        response = api_client.post(LOGIN_URL, data, format='json')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_nonexistent_user(self, api_client, db):
        """Nonexistent user returns 401."""
        data = {'email': 'nobody@test.com', 'password': 'NoPass123!'}
        response = api_client.post(LOGIN_URL, data, format='json')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─── Token Refresh ─────────────────────────────────────────────────────

class TestTokenRefresh:

    def test_refresh_success(self, api_client, user):
        """Valid refresh token returns a new access token."""
        # First login to get tokens
        login_resp = api_client.post(
            LOGIN_URL,
            {'email': user.email, 'password': 'TestPass123!'},
            format='json',
        )
        refresh_token = login_resp.data['refresh']

        # Refresh
        response = api_client.post(REFRESH_URL, {'refresh': refresh_token}, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data

    def test_refresh_invalid_token(self, api_client, db):
        """Invalid refresh token returns 401."""
        response = api_client.post(REFRESH_URL, {'refresh': 'fake-token'}, format='json')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─── /me Endpoint ──────────────────────────────────────────────────────

class TestMeEndpoint:

    def test_me_authenticated(self, auth_client, user):
        """Authenticated user gets their profile."""
        response = auth_client.get(ME_URL)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['email'] == user.email
        assert response.data['character'] == 'naruto'
        assert 'character_profile' in response.data
        assert response.data['character_profile']['name'] == 'Naruto Uzumaki'
        assert 'xp_progress_percent' in response.data

    def test_me_unauthenticated(self, api_client, db):
        """Unauthenticated request returns 401."""
        response = api_client.get(ME_URL)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─── Characters Endpoint ──────────────────────────────────────────────

class TestCharactersEndpoint:

    def test_list_characters(self, api_client, db):
        """Returns all 5 characters with profiles."""
        response = api_client.get(CHARACTERS_URL)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 5
        assert 'naruto' in response.data
        assert 'goku' in response.data
        assert 'levi' in response.data
        assert 'luffy' in response.data
        assert 'light' in response.data


# ─── Login Bonus ───────────────────────────────────────────────────────

class TestLoginBonus:

    def test_login_bonus_success(self, auth_client, user):
        """First daily login grants +5 XP."""
        response = auth_client.post(LOGIN_BONUS_URL)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['xp_gained'] == 5
        user.refresh_from_db()
        assert user.xp == 5

    def test_login_bonus_duplicate(self, auth_client, user):
        """Second daily login bonus is rejected."""
        user.last_login_bonus = date.today()
        user.save()
        response = auth_client.post(LOGIN_BONUS_URL)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


# ─── XP and Level System ──────────────────────────────────────────────

class TestXPSystem:

    def test_add_xp(self, user):
        """Adding XP increments the user's XP."""
        user.add_xp(10)
        assert user.xp == 10

    def test_level_up(self, user):
        """Reaching 200 XP triggers a level up."""
        leveled_up = user.add_xp(200)
        assert leveled_up is True
        assert user.level == 2
        assert user.xp == 200

    def test_no_level_up_below_threshold(self, user):
        """Below 200 XP, level stays at 1."""
        leveled_up = user.add_xp(199)
        assert leveled_up is False
        assert user.level == 1

    def test_max_level_cap(self, user):
        """Level cannot exceed 50."""
        user.xp = 49 * 200  # Level 50
        user.level = 50
        user.save()
        leveled_up = user.add_xp(1000)
        assert leveled_up is False
        assert user.level == 50

    def test_xp_progress_percent(self, user):
        """XP progress percentage is calculated correctly."""
        user.add_xp(50)
        assert user.xp_progress == 50
        assert user.xp_progress_percent == 25.0
