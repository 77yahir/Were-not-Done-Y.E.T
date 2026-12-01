-- Track return requests without completing the loan.

ALTER TABLE public.borrowing_records
ADD COLUMN IF NOT EXISTS return_requested_at timestamptz,
ADD COLUMN IF NOT EXISTS early_return_requested_at timestamptz;


-- Allow borrowers to initiate a return.
-- The owner must still confirm receiving the game.

CREATE OR REPLACE FUNCTION public.request_game_return(
    p_borrowing_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_owner_id uuid;
    v_title text;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    UPDATE public.borrowing_records AS b
    SET return_requested_at = now()
    FROM public.library_items AS l
    JOIN public.board_games AS g
        ON g.board_game_id = l.board_game_id
    WHERE b.borrowing_id = p_borrowing_id
      AND b.library_item_id = l.library_item_id
      AND b.borrower_user_id = v_user_id
      AND b.status IN ('active', 'overdue')
      AND b.return_requested_at IS NULL
    RETURNING l.owner_user_id, g.title
    INTO v_owner_id, v_title;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Return request not allowed';
    END IF;

    INSERT INTO public.notifications (
        user_id,
        sender_id,
        type,
        message,
        related_borrowing_id
    )
    VALUES (
        v_owner_id,
        v_user_id,
        'return_request',
        'requested to return ' || v_title,
        p_borrowing_id
    );
END;
$$;

REVOKE ALL ON FUNCTION public.request_game_return(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.request_game_return(uuid)
TO authenticated;


-- Allow owners to request their game back early.
-- The game remains unavailable until its return is confirmed.

CREATE OR REPLACE FUNCTION public.request_early_return(
    p_borrowing_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_borrower_id uuid;
    v_title text;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    UPDATE public.borrowing_records AS b
    SET early_return_requested_at = now()
    FROM public.library_items AS l
    JOIN public.board_games AS g
        ON g.board_game_id = l.board_game_id
    WHERE b.borrowing_id = p_borrowing_id
      AND b.library_item_id = l.library_item_id
      AND l.owner_user_id = v_user_id
      AND b.status IN ('active', 'overdue')
      AND b.early_return_requested_at IS NULL
      AND b.return_requested_at IS NULL
    RETURNING b.borrower_user_id, g.title
    INTO v_borrower_id, v_title;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Early return request not allowed';
    END IF;

    INSERT INTO public.notifications (
        user_id,
        sender_id,
        type,
        message,
        related_borrowing_id
    )
    VALUES (
        v_borrower_id,
        v_user_id,
        'early_return_request',
        'requested the return of ' || v_title,
        p_borrowing_id
    );
END;
$$;

REVOKE ALL ON FUNCTION public.request_early_return(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.request_early_return(uuid)
TO authenticated;
