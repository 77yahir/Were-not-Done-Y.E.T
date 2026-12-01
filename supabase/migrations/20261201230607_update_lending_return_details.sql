
-- Include return-request information in lending records.

DROP FUNCTION IF EXISTS public.get_my_lending();

CREATE FUNCTION public.get_my_lending()
RETURNS TABLE (
    borrowing_id uuid,
    borrowed_at timestamptz,
    due_at timestamptz,
    status text,
    title text,
    genre text,
    description text,
    min_players integer,
    max_players integer,
    image_url text,
    min_age integer,
    avg_playing_time integer,
    condition text,
    borrower_username text,
    return_requested_at timestamptz,
    early_return_requested_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        b.borrowing_id,
        b.borrowed_at,
        b.due_at,
        b.status,
        g.title,
        g.genre,
        g.description,
        g.min_players,
        g.max_players,
        l.image_url,
        l.min_age,
        l.avg_playing_time,
        l.condition,
        u.username,
        b.return_requested_at,
        b.early_return_requested_at

    FROM public.borrowing_records AS b

    JOIN public.library_items AS l
        ON l.library_item_id = b.library_item_id

    JOIN public.board_games AS g
        ON g.board_game_id = l.board_game_id

    JOIN public.users AS u
        ON u.user_id = b.borrower_user_id

    WHERE auth.uid() IS NOT NULL
      AND l.owner_user_id = auth.uid()
      AND b.status IN ('pending', 'active', 'overdue')

    ORDER BY b.borrowed_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_my_lending()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_my_lending()
TO authenticated;
