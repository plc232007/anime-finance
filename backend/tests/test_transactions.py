"""
Tests for Transactions and Goals — Phase 2.
Covers: CRUD, XP awarding, monthly summary, goal progress, goal completion (+100 XP).
"""
import pytest
from datetime import date, timedelta
from decimal import Decimal
from rest_framework import status

TRANSACTIONS_URL = '/api/transactions/'
SUMMARY_URL = '/api/transactions/summary/'
CATEGORIES_URL = '/api/transactions/categories/'
GOALS_URL = '/api/goals/'


# ─── Helpers ───────────────────────────────────────────────────────────

def make_transaction(client, **kwargs):
    defaults = {
        'type': 'receita',
        'amount': '1000.00',
        'category': 'salario',
        'description': 'Salário mensal',
        'date': str(date.today()),
    }
    defaults.update(kwargs)
    return client.post(TRANSACTIONS_URL, defaults, format='json')


def make_goal(client, **kwargs):
    defaults = {
        'name': 'Reserva de Emergência',
        'target_amount': '5000.00',
        'category': 'salario',
        'deadline': str(date.today() + timedelta(days=90)),
    }
    defaults.update(kwargs)
    return client.post(GOALS_URL, defaults, format='json')


# ─── Transactions CRUD ─────────────────────────────────────────────────

class TestTransactionCreate:

    def test_create_receita_success(self, auth_client, user):
        """Creating a transaction returns 201 and awards +10 XP."""
        response = make_transaction(auth_client)
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['transaction']['type'] == 'receita'
        assert response.data['xp_gained'] == 10
        user.refresh_from_db()
        assert user.xp == 10

    def test_create_despesa_success(self, auth_client, user):
        """Can create a despesa transaction."""
        response = make_transaction(
            auth_client,
            type='despesa',
            amount='250.00',
            category='alimentacao',
            description='Supermercado',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['transaction']['type'] == 'despesa'

    def test_create_awards_xp_each_time(self, auth_client, user):
        """Each transaction creation grants +10 XP (cumulative)."""
        make_transaction(auth_client)
        make_transaction(auth_client, amount='200.00')
        user.refresh_from_db()
        assert user.xp == 20

    def test_create_invalid_amount(self, auth_client):
        """Zero or negative amount is rejected."""
        response = make_transaction(auth_client, amount='-50.00')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

        response = make_transaction(auth_client, amount='0.00')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_invalid_type(self, auth_client):
        """Invalid type is rejected."""
        response = make_transaction(auth_client, type='invalido')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_invalid_category(self, auth_client):
        """Invalid category is rejected."""
        response = make_transaction(auth_client, category='viagens')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_requires_auth(self, api_client):
        """Unauthenticated POST returns 401."""
        response = make_transaction(api_client)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


class TestTransactionList:

    def test_list_own_transactions(self, auth_client, user):
        """User only sees their own transactions."""
        make_transaction(auth_client)
        make_transaction(auth_client, amount='200.00', category='lazer')
        response = auth_client.get(TRANSACTIONS_URL)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['count'] == 2

    def test_filter_by_type(self, auth_client):
        """Filter by type works correctly."""
        make_transaction(auth_client, type='receita')
        make_transaction(auth_client, type='despesa', category='alimentacao')
        response = auth_client.get(TRANSACTIONS_URL + '?type=receita')
        assert response.status_code == status.HTTP_200_OK
        for t in response.data['results']:
            assert t['type'] == 'receita'

    def test_filter_by_category(self, auth_client):
        """Filter by category works correctly."""
        make_transaction(auth_client, category='salario')
        make_transaction(auth_client, type='despesa', category='alimentacao')
        response = auth_client.get(TRANSACTIONS_URL + '?category=salario')
        assert response.status_code == status.HTTP_200_OK
        for t in response.data['results']:
            assert t['category'] == 'salario'

    def test_filter_by_month_year(self, auth_client):
        """Filter by month and year narrows results."""
        today = date.today()
        make_transaction(auth_client, date=str(today))
        # Create one from last month
        last_month = today.replace(day=1) - timedelta(days=1)
        make_transaction(auth_client, date=str(last_month))
        response = auth_client.get(
            TRANSACTIONS_URL + f'?month={today.month}&year={today.year}'
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['count'] == 1

    def test_list_requires_auth(self, api_client):
        """Unauthenticated GET returns 401."""
        response = api_client.get(TRANSACTIONS_URL)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


class TestTransactionDetail:

    def test_retrieve_transaction(self, auth_client):
        """Can retrieve a single transaction."""
        create_resp = make_transaction(auth_client)
        tx_id = create_resp.data['transaction']['id']
        response = auth_client.get(f'{TRANSACTIONS_URL}{tx_id}/')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['id'] == tx_id

    def test_update_transaction(self, auth_client):
        """Can update a transaction via PUT."""
        create_resp = make_transaction(auth_client)
        tx_id = create_resp.data['transaction']['id']
        update_data = {
            'type': 'despesa',
            'amount': '150.00',
            'category': 'lazer',
            'description': 'Cinema',
            'date': str(date.today()),
        }
        response = auth_client.put(f'{TRANSACTIONS_URL}{tx_id}/', update_data, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['type'] == 'despesa'
        assert response.data['category'] == 'lazer'

    def test_partial_update_transaction(self, auth_client):
        """Can partially update a transaction via PATCH."""
        create_resp = make_transaction(auth_client)
        tx_id = create_resp.data['transaction']['id']
        response = auth_client.patch(
            f'{TRANSACTIONS_URL}{tx_id}/',
            {'description': 'Atualizado'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['description'] == 'Atualizado'

    def test_delete_transaction(self, auth_client):
        """Can delete a transaction."""
        create_resp = make_transaction(auth_client)
        tx_id = create_resp.data['transaction']['id']
        response = auth_client.delete(f'{TRANSACTIONS_URL}{tx_id}/')
        assert response.status_code == status.HTTP_204_NO_CONTENT
        # Confirm gone
        assert auth_client.get(f'{TRANSACTIONS_URL}{tx_id}/').status_code == 404

    def test_cannot_access_other_user_transaction(self, auth_client, create_user, api_client):
        """User cannot access another user's transaction."""
        create_resp = make_transaction(auth_client)
        tx_id = create_resp.data['transaction']['id']
        # Second user
        other_user = create_user(email='other@test.com', username='other')
        api_client.force_authenticate(user=other_user)
        response = api_client.get(f'{TRANSACTIONS_URL}{tx_id}/')
        assert response.status_code == status.HTTP_404_NOT_FOUND


# ─── Monthly Summary ───────────────────────────────────────────────────

class TestMonthlySummary:

    def test_summary_empty(self, auth_client):
        """Summary with no transactions returns zeroes."""
        response = auth_client.get(SUMMARY_URL)
        assert response.status_code == status.HTTP_200_OK
        assert float(response.data['total_receitas']) == 0
        assert float(response.data['total_despesas']) == 0
        assert float(response.data['saldo']) == 0

    def test_summary_with_transactions(self, auth_client):
        """Summary aggregates receitas and despesas correctly."""
        today = date.today()
        make_transaction(auth_client, type='receita', amount='3000.00', category='salario')
        make_transaction(auth_client, type='receita', amount='500.00', category='freelas')
        make_transaction(auth_client, type='despesa', amount='800.00', category='alimentacao')
        response = auth_client.get(
            SUMMARY_URL + f'?month={today.month}&year={today.year}'
        )
        assert response.status_code == status.HTTP_200_OK
        assert float(response.data['total_receitas']) == 3500.0
        assert float(response.data['total_despesas']) == 800.0
        assert float(response.data['saldo']) == 2700.0

    def test_summary_by_category(self, auth_client):
        """Summary includes per-category breakdown for non-zero categories."""
        make_transaction(auth_client, type='receita', amount='3000.00', category='salario')
        make_transaction(auth_client, type='despesa', amount='200.00', category='alimentacao')
        response = auth_client.get(SUMMARY_URL)
        categories = [c['category'] for c in response.data['by_category']]
        assert 'salario' in categories
        assert 'alimentacao' in categories
        # Zero categories should not appear
        assert 'lazer' not in categories


class TestCategoriesList:

    def test_list_categories(self, auth_client):
        """Returns all 8 categories."""
        response = auth_client.get(CATEGORIES_URL)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 8
        keys = [c['key'] for c in response.data]
        assert 'salario' in keys
        assert 'alimentacao' in keys


# ─── Goals ─────────────────────────────────────────────────────────────

class TestGoalCreate:

    def test_create_goal_success(self, auth_client):
        """Creating a goal returns 201."""
        response = make_goal(auth_client)
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['name'] == 'Reserva de Emergência'
        assert float(response.data['target_amount']) == 5000.0

    def test_create_invalid_target(self, auth_client):
        """Zero or negative target_amount is rejected."""
        response = make_goal(auth_client, target_amount='-100.00')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_requires_auth(self, api_client):
        """Unauthenticated POST returns 401."""
        response = make_goal(api_client)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


class TestGoalProgress:

    def test_goal_progress_from_transactions(self, auth_client):
        """Goal current_amount reflects matching transactions."""
        make_transaction(auth_client, type='receita', amount='2000.00', category='salario')
        goal_resp = make_goal(auth_client, target_amount='5000.00', category='salario')
        goal_id = goal_resp.data['id']

        response = auth_client.get(f'{GOALS_URL}{goal_id}/')
        assert response.status_code == status.HTTP_200_OK
        assert float(response.data['current_amount']) == 2000.0
        assert response.data['progress_percent'] == 40.0
        assert response.data['is_achieved'] is False

    def test_goal_achieved_when_full(self, auth_client):
        """Goal is achieved when current_amount >= target_amount."""
        make_transaction(auth_client, type='receita', amount='6000.00', category='salario')
        goal_resp = make_goal(auth_client, target_amount='5000.00', category='salario')
        goal_id = goal_resp.data['id']

        response = auth_client.get(f'{GOALS_URL}{goal_id}/')
        assert response.data['is_achieved'] is True
        assert response.data['progress_percent'] == 100.0

    def test_goal_no_category_filter(self, auth_client):
        """Goals with no category track ALL receita transactions."""
        make_transaction(auth_client, type='receita', amount='1000.00', category='salario')
        make_transaction(auth_client, type='receita', amount='500.00', category='freelas')
        goal_resp = make_goal(auth_client, target_amount='2000.00', category='')
        goal_id = goal_resp.data['id']

        response = auth_client.get(f'{GOALS_URL}{goal_id}/')
        assert float(response.data['current_amount']) == 1500.0


class TestGoalCRUD:

    def test_list_goals(self, auth_client):
        """User sees only their own goals."""
        make_goal(auth_client)
        make_goal(auth_client, name='Viagem')
        response = auth_client.get(GOALS_URL)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['count'] == 2

    def test_update_goal(self, auth_client):
        """Can update a goal's name and target."""
        goal_resp = make_goal(auth_client)
        goal_id = goal_resp.data['id']
        update_data = {
            'name': 'Novo nome',
            'target_amount': '10000.00',
            'deadline': str(date.today() + timedelta(days=180)),
            'category': '',
        }
        response = auth_client.put(f'{GOALS_URL}{goal_id}/', update_data, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'Novo nome'

    def test_delete_goal(self, auth_client):
        """Can delete a goal."""
        goal_resp = make_goal(auth_client)
        goal_id = goal_resp.data['id']
        response = auth_client.delete(f'{GOALS_URL}{goal_id}/')
        assert response.status_code == status.HTTP_204_NO_CONTENT


class TestGoalComplete:

    def test_complete_goal_awards_xp(self, auth_client, user):
        """Completing a goal grants +100 XP."""
        goal_resp = make_goal(auth_client)
        goal_id = goal_resp.data['id']
        response = auth_client.post(f'{GOALS_URL}{goal_id}/complete/')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['xp_gained'] == 100
        user.refresh_from_db()
        assert user.xp == 100

    def test_complete_goal_twice_fails(self, auth_client):
        """Completing an already-completed goal returns 400."""
        goal_resp = make_goal(auth_client)
        goal_id = goal_resp.data['id']
        auth_client.post(f'{GOALS_URL}{goal_id}/complete/')
        response = auth_client.post(f'{GOALS_URL}{goal_id}/complete/')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_complete_nonexistent_goal(self, auth_client):
        """Completing a nonexistent goal returns 404."""
        response = auth_client.post(f'{GOALS_URL}9999/complete/')
        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_complete_goal_marks_completed(self, auth_client):
        """Completed flag and completed_at are set after completion."""
        goal_resp = make_goal(auth_client)
        goal_id = goal_resp.data['id']
        auth_client.post(f'{GOALS_URL}{goal_id}/complete/')
        response = auth_client.get(f'{GOALS_URL}{goal_id}/')
        assert response.data['completed'] is True
        assert response.data['completed_at'] is not None
