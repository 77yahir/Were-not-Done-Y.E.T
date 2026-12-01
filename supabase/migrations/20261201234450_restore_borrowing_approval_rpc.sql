
-- Track the borrowing approval workflow in migrations.
-- Only the game owner can approve or decline a request.

CREATE OR REPLACE FUNCTION public.respond_to_borrow_request(
    p_borrowing_id uuid,
    p_approve boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_item_id uuid;
    v_due_at timestamptz;
    v_borrower_id uuid;
    v_title text;
    v_available boolean;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT
        b.library_item_id,
        b.due_at,
        b.borrower_user_id,
        g.title
    INTO
        v_item_id,
        v_due_at,
        v_borrower_id,
        v_title
    FROM public.borrowing_records AS b
    JOIN public.library_items AS l
        ON l.library_item_id = b.library_item_id
    JOIN public.board_games AS g
        ON g.board_game_id = l.board_game_id
    WHERE b.borrowing_id = p_borrowing_id
      AND b.status = 'pending'
      AND l.owner_user_id = v_user_id
    FOR UPDATE OF b, l;

    IF v_item_id IS NULL THEN
        RAISE EXCEPTION 'Request not found';
    END IF;

    IF p_approve THEN
        IF v_due_at <= now() THEN
            RAISE EXCEPTION 'Due date has already passed';
        END IF;

        SELECT l.is_available
        INTO v_available
        FROM public.library_items AS l
        WHERE l.library_item_id = v_item_id;

        IF NOT v_available THEN
            RAISE EXCEPTION 'Game is already borrowed';
        END IF;

        UPDATE public.borrowing_records
        SET status = 'active',
            borrowed_at = now()
        WHERE borrowing_id = p_borrowing_id;

        UPDATE public.library_items
        SET is_available = false
        WHERE library_item_id = v_item_id;
    ELSE
        UPDATE public.borrowing_records
        SET status = 'declined'
        WHERE borrowing_id = p_borrowing_id;
    END IF;

    UPDATE public.notifications
    SET type = 'borrow_request_resolved',
        is_read = true,
        message = message ||
            CASE
                WHEN p_approve THEN ' (approved)'
                ELSE ' (declined)'
            END
    WHERE related_borrowing_id = p_borrowing_id
      AND type = 'borrow_request';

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
        'borrow_response',
        CASE
            WHEN p_approve THEN
                format('approved your request for %s', v_title)
            ELSE
                format('declined your request for %s', v_title)
        END,
        p_borrowing_id
    );
END;
$$;

REVOKE ALL ON FUNCTION
public.respond_to_borrow_request(uuid, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.respond_to_borrow_request(uuid, boolean)
TO authenticated;
