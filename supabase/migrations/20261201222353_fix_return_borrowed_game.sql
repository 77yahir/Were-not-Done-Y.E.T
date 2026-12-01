
-- Fix the missing library_items join when returning a game.

CREATE OR REPLACE FUNCTION public.return_borrowed_game(
    p_borrowing_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_item_id uuid;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT b.library_item_id
    INTO v_item_id
    FROM public.borrowing_records AS b
    JOIN public.library_items AS l
        ON l.library_item_id = b.library_item_id
    WHERE b.borrowing_id = p_borrowing_id
      AND b.status IN ('active', 'overdue')
      AND l.owner_user_id = v_user_id
    FOR UPDATE OF b, l;

    IF v_item_id IS NULL THEN
        RAISE EXCEPTION 'Active loan not found';
    END IF;

    UPDATE public.borrowing_records
    SET status = 'returned',
        returned_at = now()
    WHERE borrowing_id = p_borrowing_id;

    UPDATE public.library_items
    SET is_available = true
    WHERE library_item_id = v_item_id;
END;
$$;

REVOKE ALL ON FUNCTION public.return_borrowed_game(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.return_borrowed_game(uuid)
TO authenticated;
