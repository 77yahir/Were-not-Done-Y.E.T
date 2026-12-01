
-- Retrieve the combined game libraries of approved
-- community members.
-- Only approved members may view the collection.

CREATE OR REPLACE FUNCTION public.get_community_library(
    p_group_id uuid
)
RETURNS TABLE (
    library_item_id uuid,
    board_game_id uuid,
    owner_user_id uuid,
    owner_username text,
    owner_avatar_id text,
    title text,
    min_players integer,
    max_players integer,
    genre text,
    description text,
    condition text,
    is_available boolean,
    image_url text,
    min_age integer,
    avg_playing_time integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_viewer_id uuid := auth.uid();
BEGIN
    IF v_viewer_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Verify that the caller is an approved member.
    IF NOT EXISTS (
        SELECT 1
        FROM public.group_memberships AS m
        WHERE m.group_id = p_group_id
          AND m.user_id = v_viewer_id
          AND m.status = 'approved'
    ) THEN
        RAISE EXCEPTION
            'Not authorized to view community library';
    END IF;

    RETURN QUERY
    SELECT
        l.library_item_id,
        b.board_game_id,
        l.owner_user_id,
        u.username,
        u.avatar_id,
        b.title,
        b.min_players,
        b.max_players,
        b.genre,
        b.description,
        l.condition,
        l.is_available,
        l.image_url,
        l.min_age,
        l.avg_playing_time

    FROM public.library_items AS l

    JOIN public.board_games AS b
        ON b.board_game_id = l.board_game_id

    JOIN public.users AS u
        ON u.user_id = l.owner_user_id

    WHERE EXISTS (
        SELECT 1
        FROM public.group_memberships AS m
        WHERE m.group_id = p_group_id
          AND m.user_id = l.owner_user_id
          AND m.status = 'approved'
    )

    ORDER BY b.title, u.username, l.library_item_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_community_library(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_community_library(uuid)
TO authenticated;
