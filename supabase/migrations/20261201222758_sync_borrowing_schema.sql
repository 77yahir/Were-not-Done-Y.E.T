
-- Synchronize the borrowing schema and notification
-- permissions with the existing borrowing workflow.

ALTER TABLE public.borrowing_records
DROP CONSTRAINT IF EXISTS borrowing_records_status_check;

ALTER TABLE public.borrowing_records
ADD CONSTRAINT borrowing_records_status_check
CHECK (
    status IN (
        'pending',
        'active',
        'declined',
        'returned',
        'overdue',
        'cancelled'
    )
);

-- Notifications can identify the sender.
ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS sender_id uuid;

ALTER TABLE public.notifications
DROP CONSTRAINT IF EXISTS notifications_sender_id_fkey;

ALTER TABLE public.notifications
ADD CONSTRAINT notifications_sender_id_fkey
FOREIGN KEY (sender_id)
REFERENCES public.users(user_id)
ON DELETE SET NULL;

-- Borrowers can view their own borrowing records.
DROP POLICY IF EXISTS "read my borrowings"
ON public.borrowing_records;

CREATE POLICY "read my borrowings"
ON public.borrowing_records
FOR SELECT
TO authenticated
USING (borrower_user_id = auth.uid());

-- Users can read their own notifications.
DROP POLICY IF EXISTS "read own notifications"
ON public.notifications;

CREATE POLICY "read own notifications"
ON public.notifications
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Users can update their own notifications.
DROP POLICY IF EXISTS "update own notifications"
ON public.notifications;

CREATE POLICY "update own notifications"
ON public.notifications
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());
