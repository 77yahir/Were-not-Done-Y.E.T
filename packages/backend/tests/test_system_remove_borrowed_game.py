# System tests for removing a game that has been borrowed.
#
# A game that was lent out and returned can be removed, and its old
# borrowing records go with it. A game that is lent out right now, or
# has a pending request, can't be removed.
#
# Requests go through the FastAPI router, the login check and the
# service to the local Supabase database. Borrowing records are
# written straight to the database so each test can set up the exact
# state it needs.

from datetime import datetime, timedelta, timezone

import pytest
from supabase import create_client

GAME = {
    "p_title": "Azul",
    "p_min_players": 2,
    "p_max_players": 4,
    "p_genre": "Abstract",
    "p_description": "Tile drafting",
    "p_condition": "good",
}


@pytest.fixture
def admin(test_config):
    url, _, service_key = test_config
    return create_client(url, service_key)


def logged_in_as(user):
    token = user.auth.get_session().access_token
    return {"Authorization": f"Bearer {token}"}


def lend_game(admin, library_item_id, borrower, status):
    due_at = datetime.now(timezone.utc) + timedelta(days=7)

    return admin.table("borrowing_records").insert({
        "library_item_id": library_item_id,
        "borrower_user_id": borrower.auth.get_user().user.id,
        "due_at": due_at.isoformat(),
        "status": status,
    }).execute().data[0]["borrowing_id"]


def remove(api, owner, library_item_id):
    return api.delete(
        f"/api/games/library/{library_item_id}",
        headers=logged_in_as(owner),
    )


def owned_ids(owner):
    games = owner.rpc("get_my_library").execute().data
    return [game["library_item_id"] for game in games]


def borrowing_exists(admin, borrowing_id):
    rows = admin.table("borrowing_records") \
        .select("borrowing_id") \
        .eq("borrowing_id", borrowing_id) \
        .execute().data

    return rows != []


@pytest.mark.parametrize("status", ["returned", "declined", "cancelled"])
def test_owner_removes_a_game_with_finished_loans(
    api, admin, test_users, status
):
    owner, borrower, _ = test_users
    library_item_id = owner.rpc("add_game_to_library", GAME).execute().data
    borrowing_id = lend_game(admin, library_item_id, borrower, status)

    response = remove(api, owner, library_item_id)

    assert response.status_code == 200
    assert library_item_id not in owned_ids(owner)
    assert not borrowing_exists(admin, borrowing_id)


@pytest.mark.parametrize("status", ["pending", "active", "overdue"])
def test_owner_cannot_remove_a_game_in_use(
    api, admin, test_users, status
):
    owner, borrower, _ = test_users
    library_item_id = owner.rpc("add_game_to_library", GAME).execute().data
    borrowing_id = lend_game(admin, library_item_id, borrower, status)

    response = remove(api, owner, library_item_id)

    assert response.status_code == 409
    assert response.json()["detail"] == (
        "Game is lent out or has a pending request"
    )
    assert library_item_id in owned_ids(owner)
    assert borrowing_exists(admin, borrowing_id)


def test_other_user_still_cannot_remove_a_returned_game(
    api, admin, test_users
):
    owner, borrower, _ = test_users
    library_item_id = owner.rpc("add_game_to_library", GAME).execute().data
    borrowing_id = lend_game(admin, library_item_id, borrower, "returned")

    response = remove(api, borrower, library_item_id)

    assert response.status_code == 404
    assert library_item_id in owned_ids(owner)
    assert borrowing_exists(admin, borrowing_id)
