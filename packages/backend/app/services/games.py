from postgrest.exceptions import APIError

from app.db.supabase import get_user_supabase_client

# Postgres "object in use" code, raised when a game is lent out
# or has a pending request
GAME_IN_USE_CODE = "55006"

class GameInUseError(Exception):
    pass

def add_game_to_library(
    title: str,
    min_players: int,
    max_players: int,
    genre: str,
    description: str,
    condition: str,
    image_url: str | None,
    min_age: int | None,
    avg_playing_time: int | None,
    access_token: str
):

    client = get_user_supabase_client(access_token)

    response = client.rpc(
        "add_game_to_library",
        {
            "p_title": title,
            "p_min_players": min_players,
            "p_max_players": max_players,
            "p_genre": genre,
            "p_description": description,
            "p_condition": condition,
            "p_image_url": image_url,
            "p_min_age": min_age,
            "p_avg_playing_time": avg_playing_time
        }
    ).execute()

    return response.data

def remove_game_from_library(library_item_id: str, access_token: str):

    client = get_user_supabase_client(access_token)

    try:
        response = (
            client.table("library_items")
            .delete()
            .eq("library_item_id", library_item_id)
            .execute()
        )
    except APIError as error:
        if error.code == GAME_IN_USE_CODE:
            raise GameInUseError(error.message) from error
        raise

    if not response.data:
        raise ValueError("Game not found or removal not allowed")

def get_library(access_token: str):
    client = get_user_supabase_client(access_token)

    response = client.rpc(
        "get_my_library"
    ).execute()

    return response.data
