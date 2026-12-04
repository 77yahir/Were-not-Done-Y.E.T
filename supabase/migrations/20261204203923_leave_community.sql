
-- Allow approved members and admins to leave a community.
-- The community creator cannot leave their own community.

CREATE OR REPLACE FUNCTION public.leave_community(
    p_group_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_owner_id uuid;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT created_by_user_id
    INTO v_owner_id
    FROM public.community_groups
    WHERE group_id = p_group_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Community not found';
    END IF;

    IF v_owner_id = v_user_id THEN
        RAISE EXCEPTION
            'Community owners cannot leave their own community';
    END IF;

    UPDATE public.group_memberships
    SET
        status = 'removed',
        role = 'member',
        reviewed_at = now()
    WHERE group_id = p_group_id
      AND user_id = v_user_id
      AND status = 'approved'
      AND role IN ('member', 'admin');

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'You are not an approved member of this community';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.leave_community(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.leave_community(uuid)
TO authenticated;
