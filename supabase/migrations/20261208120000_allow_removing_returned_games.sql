-- Let owners remove a game that has been borrowed before.
--
-- Borrowing records used to block the delete forever, even
-- after the game was returned. Now finished records (returned,
-- declined, cancelled) are deleted along with the game. A game
-- that is lent out or has a pending request still can't be
-- removed.

ALTER TABLE public.borrowing_records
DROP CONSTRAINT IF EXISTS borrowing_records_library_item_id_fkey;

ALTER TABLE public.borrowing_records
ADD CONSTRAINT borrowing_records_library_item_id_fkey
FOREIGN KEY (library_item_id)
REFERENCES public.library_items(library_item_id)
ON DELETE CASCADE;

-- Runs as the function owner so it can see every borrowing
-- record for the game, not just the ones the owner may read.
CREATE OR REPLACE FUNCTION public.prevent_removing_borrowed_game()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.borrowing_records
        WHERE library_item_id = OLD.library_item_id
          AND status IN ('pending', 'active', 'overdue')
    ) THEN
        -- 55006 is Postgres's "object in use" error code
        RAISE EXCEPTION 'Game is lent out or has a pending request'
            USING ERRCODE = '55006';
    END IF;

    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS prevent_removing_borrowed_game
ON public.library_items;

CREATE TRIGGER prevent_removing_borrowed_game
BEFORE DELETE ON public.library_items
FOR EACH ROW
EXECUTE FUNCTION public.prevent_removing_borrowed_game();
