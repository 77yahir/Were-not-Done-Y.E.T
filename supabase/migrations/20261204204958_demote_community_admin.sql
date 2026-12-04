-- Allow community owners to revoke admin privileges
-- without removing the member from the community.

CREATE OR REPLACE FUNCTION public.demote_community_admin(
    p_group_id uuid,
    p_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.community_groups
        WHERE group_id = p_group_id
          AND created_by_user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Only the creator can demote admins';
    END IF;

    UPDATE public.group_memberships
    SET role = 'member'
    WHERE group_id = p_group_id
      AND user_id = p_user_id
      AND role = 'admin'
      AND status = 'approved'
      AND user_id <> auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'User must be an approved admin';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
public.demote_community_admin(uuid, uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.demote_community_admin(uuid, uuid)
TO authenticated;