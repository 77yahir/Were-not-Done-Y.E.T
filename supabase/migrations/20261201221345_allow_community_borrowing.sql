
-- Allow borrowing between accepted friends or
-- approved members of a shared community.

CREATE OR REPLACE FUNCTION public.request_borrow(
    p_library_item_id uuid,
    p_due_at timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_owner_id uuid;
    v_available boolean;
    v_id uuid;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF p_due_at IS NULL OR p_due_at <= now() THEN
        RAISE EXCEPTION 'Due date must be in the future';
    END IF;

    SELECT l.owner_user_id, l.is_available
    INTO v_owner_id, v_available
    FROM public.library_items AS l
    WHERE l.library_item_id = p_library_item_id
    FOR UPDATE;

    IF v_owner_id IS NULL THEN
        RAISE EXCEPTION 'Game not found';
    END IF;

    IF v_owner_id = v_user_id THEN
        RAISE EXCEPTION 'You cannot borrow your own game';
    END IF;

    -- Allow accepted friends OR approved members
    -- of at least one shared community.
    IF NOT EXISTS (
        SELECT 1
        FROM public.friendships AS f
        WHERE f.status = 'accepted'
          AND (
              (
                  f.requester_user_id = v_user_id
                  AND f.recipient_user_id = v_owner_id
              )
              OR
              (
                  f.recipient_user_id = v_user_id
                  AND f.requester_user_id = v_owner_id
              )
          )
    )
    AND NOT EXISTS (
        SELECT 1
        FROM public.group_memberships AS borrower
        JOIN public.group_memberships AS owner
            ON owner.group_id = borrower.group_id
        WHERE borrower.user_id = v_user_id
          AND owner.user_id = v_owner_id
          AND borrower.status = 'approved'
          AND owner.status = 'approved'
    ) THEN
        RAISE EXCEPTION
            'You can only borrow from friends or community members';
    END IF;

    IF NOT v_available THEN
        RAISE EXCEPTION 'Game is already borrowed';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.borrowing_records AS b
        WHERE b.library_item_id = p_library_item_id
          AND b.borrower_user_id = v_user_id
          AND b.status = 'pending'
    ) THEN
        RAISE EXCEPTION 'You already requested this game';
    END IF;

    INSERT INTO public.borrowing_records (
        library_item_id,
        borrower_user_id,
        due_at,
        status
    )
    VALUES (
        p_library_item_id,
        v_user_id,
        p_due_at,
        'pending'
    )
    RETURNING borrowing_id INTO v_id;

    -- Notify the actual owner of the selected game.
    INSERT INTO public.notifications (
        user_id,
        sender_id,
        type,
        message,
        related_borrowing_id
    )
    SELECT
        v_owner_id,
        v_user_id,
        'borrow_request',
        'wants to borrow ' || g.title,
        v_id
    FROM public.library_items AS l
    JOIN public.board_games AS g
        ON g.board_game_id = l.board_game_id
    WHERE l.library_item_id = p_library_item_id;

    RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.request_borrow(uuid, timestamptz)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.request_borrow(uuid, timestamptz)
TO authenticated;
