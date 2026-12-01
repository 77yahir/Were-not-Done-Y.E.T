
import pytest
from postgrest.exceptions import APIError
from datetime import datetime, timedelta, timezone


GAME = {
    "p_title": "Catan",
    "p_min_players": 3,
    "p_max_players": 4,
    "p_genre": "Strategy",
    "p_description": "Trade and build settlements",
    "p_condition": "good",
}


def user_id(client):
    return str(client.auth.get_user().user.id)


def create_community(owner):
    return owner.rpc(
        "create_community",
        {"p_name": "Community Library Test"}
    ).execute().data


def request_membership(member, group_id):
    member.rpc(
        "request_to_join_community",
        {"p_group_id": group_id}
    ).execute()

    return member.table("group_memberships") \
        .select("membership_id") \
        .eq("group_id", group_id) \
        .single() \
        .execute().data["membership_id"]


def approve_member(owner, member, group_id):
    membership_id = request_membership(member, group_id)

    owner.rpc(
        "review_join_request",
        {
            "p_membership_id": membership_id,
            "p_decision": "approved",
        }
    ).execute()


def add_game(owner):
    return owner.rpc(
        "add_game_to_library", GAME
    ).execute().data


def get_library(client, group_id):
    return client.rpc(
        "get_community_library",
        {"p_group_id": group_id}
    ).execute().data


def request_game(client, item_id):
    due_at = datetime.now(timezone.utc) + timedelta(days=7)

    return client.rpc(
        "request_borrow",
        {
            "p_library_item_id": item_id,
            "p_due_at": due_at.isoformat(),
        }
    ).execute().data


def approve_borrowing(owner, borrowing_id):
    owner.rpc(
        "respond_to_borrow_request",
        {
            "p_borrowing_id": borrowing_id,
            "p_approve": True,
        }
    ).execute()


def test_library_contains_approved_members_games(test_users):
    owner, member, outsider = test_users

    group_id = create_community(owner)
    approve_member(owner, member, group_id)

    owner_item = add_game(owner)
    member_item = add_game(member)
    outsider_item = add_game(outsider)

    games = get_library(member, group_id)

    item_ids = {
        game["library_item_id"] for game in games
    }

    assert item_ids == {owner_item, member_item}
    assert outsider_item not in item_ids

    owners = {
        game["owner_user_id"] for game in games
    }

    assert owners == {user_id(owner), user_id(member)}


def test_nonmember_cannot_view_community_library(test_users):
    owner, _, outsider = test_users

    group_id = create_community(owner)
    add_game(owner)

    with pytest.raises(APIError) as exc_info:
        get_library(outsider, group_id)

    assert exc_info.value.message == (
        "Not authorized to view community library"
    )


def test_pending_member_cannot_view_library(test_users):
    owner, member, _ = test_users

    group_id = create_community(owner)
    request_membership(member, group_id)
    add_game(owner)

    with pytest.raises(APIError) as exc_info:
        get_library(member, group_id)

    assert exc_info.value.message == (
        "Not authorized to view community library"
    )


def test_anonymous_cannot_view_library(
    test_users, anonymous_client
):
    owner, _, _ = test_users
    group_id = create_community(owner)

    with pytest.raises(APIError) as exc_info:
        get_library(anonymous_client, group_id)

    assert exc_info.value.code == "42501"


def test_community_member_can_borrow_without_friendship(test_users):
    owner, member, _ = test_users

    group_id = create_community(owner)
    approve_member(owner, member, group_id)

    item_id = add_game(owner)

    assert member.rpc(
        "get_accepted_friends"
    ).execute().data == []

    borrowing_id = request_game(member, item_id)

    lending = owner.rpc("get_my_lending").execute().data

    loan = next(
        record for record in lending
        if record["borrowing_id"] == borrowing_id
    )

    assert loan["status"] == "pending"

    notifications = owner.table("notifications") \
        .select("*") \
        .eq("related_borrowing_id", borrowing_id) \
        .execute().data

    assert any(
        notification["type"] == "borrow_request"
        and notification["sender_id"] == user_id(member)
        for notification in notifications
    )


def test_unrelated_user_cannot_borrow(test_users):
    owner, _, outsider = test_users

    item_id = add_game(owner)

    with pytest.raises(APIError) as exc_info:
        request_game(outsider, item_id)

    assert exc_info.value.message == (
        "You can only borrow from friends or community members"
    )


def test_user_cannot_borrow_own_game(test_users):
    owner, _, _ = test_users

    item_id = add_game(owner)

    with pytest.raises(APIError) as exc_info:
        request_game(owner, item_id)

    assert exc_info.value.message == (
        "You cannot borrow your own game"
    )


def test_duplicate_borrowing_request_is_rejected(test_users):
    owner, member, _ = test_users

    group_id = create_community(owner)
    approve_member(owner, member, group_id)

    item_id = add_game(owner)
    request_game(member, item_id)

    with pytest.raises(APIError) as exc_info:
        request_game(member, item_id)

    assert exc_info.value.message == (
        "You already requested this game"
    )


@pytest.fixture
def active_loan(test_users):
    owner, borrower, outsider = test_users

    group_id = create_community(owner)
    approve_member(owner, borrower, group_id)

    item_id = add_game(owner)
    borrowing_id = request_game(borrower, item_id)

    approve_borrowing(owner, borrowing_id)

    return owner, borrower, outsider, item_id, borrowing_id


def get_loan(borrower, borrowing_id):
    return borrower.table("borrowing_records") \
        .select("*") \
        .eq("borrowing_id", borrowing_id) \
        .single() \
        .execute().data


def game_available(owner, item_id):
    return owner.table("library_items") \
        .select("is_available") \
        .eq("library_item_id", item_id) \
        .single() \
        .execute().data["is_available"]


def test_borrower_can_request_return(active_loan):
    owner, borrower, _, item_id, borrowing_id = active_loan

    borrower.rpc(
        "request_game_return",
        {"p_borrowing_id": borrowing_id}
    ).execute()

    loan = get_loan(borrower, borrowing_id)

    assert loan["return_requested_at"] is not None
    assert loan["status"] == "active"
    assert game_available(owner, item_id) is False


def test_owner_can_request_early_return(active_loan):
    owner, borrower, _, item_id, borrowing_id = active_loan

    owner.rpc(
        "request_early_return",
        {"p_borrowing_id": borrowing_id}
    ).execute()

    loan = get_loan(borrower, borrowing_id)

    assert loan["early_return_requested_at"] is not None
    assert loan["status"] == "active"
    assert game_available(owner, item_id) is False


def test_outsider_cannot_manage_return(active_loan):
    _, _, outsider, _, borrowing_id = active_loan

    for function in [
        "request_game_return",
        "request_early_return",
        "return_borrowed_game",
    ]:
        with pytest.raises(APIError):
            outsider.rpc(
                function,
                {"p_borrowing_id": borrowing_id}
            ).execute()


def test_duplicate_return_request_is_rejected(active_loan):
    _, borrower, _, _, borrowing_id = active_loan

    borrower.rpc(
        "request_game_return",
        {"p_borrowing_id": borrowing_id}
    ).execute()

    with pytest.raises(APIError) as exc_info:
        borrower.rpc(
            "request_game_return",
            {"p_borrowing_id": borrowing_id}
        ).execute()

    assert exc_info.value.message == (
        "Return request not allowed"
    )


def test_borrower_cannot_confirm_physical_return(active_loan):
    owner, borrower, _, item_id, borrowing_id = active_loan

    with pytest.raises(APIError):
        borrower.rpc(
            "return_borrowed_game",
            {"p_borrowing_id": borrowing_id}
        ).execute()

    assert game_available(owner, item_id) is False


def test_owner_confirms_return_and_restores_availability(active_loan):
    owner, borrower, _, item_id, borrowing_id = active_loan

    borrower.rpc(
        "request_game_return",
        {"p_borrowing_id": borrowing_id}
    ).execute()

    owner.rpc(
        "return_borrowed_game",
        {"p_borrowing_id": borrowing_id}
    ).execute()

    loan = get_loan(borrower, borrowing_id)

    assert loan["status"] == "returned"
    assert loan["returned_at"] is not None
    assert game_available(owner, item_id) is True
