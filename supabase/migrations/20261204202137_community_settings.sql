
-- Allow community owners to update community information.

CREATE OR REPLACE FUNCTION public.update_community(
    p_group_id uuid,
    p_name text,
    p_description text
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

    IF v_owner_id <> v_user_id THEN
        RAISE EXCEPTION 'Not authorized to update community';
    END IF;

    IF p_name IS NULL
       OR char_length(btrim(p_name)) NOT BETWEEN 1 AND 75
    THEN
        RAISE EXCEPTION 'Invalid community name';
    END IF;

    IF char_length(p_description) > 1000 THEN
        RAISE EXCEPTION 'Community description is too long';
    END IF;

    UPDATE public.community_groups
    SET
        name = btrim(p_name),
        description = NULLIF(btrim(p_description), '')
    WHERE group_id = p_group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_community(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.update_community(uuid, text, text)
TO authenticated;


-- Only the community owner may permanently delete it.
-- Foreign keys cascade deletion to memberships and messages.

CREATE OR REPLACE FUNCTION public.delete_community(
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

    IF v_owner_id <> v_user_id THEN
        RAISE EXCEPTION 'Not authorized to delete community';
    END IF;

    DELETE FROM public.community_groups
    WHERE group_id = p_group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_community(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.delete_community(uuid)
TO authenticated;
