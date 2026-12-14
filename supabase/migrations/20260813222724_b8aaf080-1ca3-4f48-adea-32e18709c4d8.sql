-- 1. Remove the over-permissive policies identified
DROP POLICY IF EXISTS "Users can view active events" ON public.power_events;
DROP POLICY IF EXISTS "Anyone can view active power_events" ON public.power_events;

-- 2. Create the unified and secure SELECT policy for members
-- This allows viewing active AND blocked events, but HIDES soft-deleted ones (deleted_at IS NOT NULL)
CREATE POLICY "Authenticated users can view non-deleted power_events"
ON public.power_events
FOR SELECT
TO authenticated
USING (deleted_at IS NULL);

-- 3. Ensure Admin policy remains active and clear
-- Policies are additive (OR), so this admin-specific policy grants full access regardless of the member policy.
DROP POLICY IF EXISTS "Admins can manage power_events" ON public.power_events;
CREATE POLICY "Admins can manage power_events"
ON public.power_events
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
