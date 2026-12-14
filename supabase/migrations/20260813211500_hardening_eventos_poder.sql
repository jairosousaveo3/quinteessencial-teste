-- Hardening Eventos do Poder - Secure Policies and Grants

-- 1. Remove Permissive Policies on event_registrations
DROP POLICY IF EXISTS "Anyone can view registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can unregister themselves" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can register themselves" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can update their own registration status" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can manage registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can view all registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can view their own registrations" ON public.event_registrations;

-- 2. Create Correct Policies for event_registrations
-- Members: Only see their own registrations
CREATE POLICY "Users can view their own registrations"
ON public.event_registrations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins: Full access
CREATE POLICY "Admins can manage all registrations"
ON public.event_registrations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- No policy for INSERT, UPDATE, DELETE for common users.
-- They must use RPC functions which are SECURITY DEFINER.

-- 3. Correct Policies for power_events
DROP POLICY IF EXISTS "Anyone can view power_events" ON public.power_events;
DROP POLICY IF EXISTS "Admins can manage power_events" ON public.power_events;

CREATE POLICY "Anyone can view active power_events"
ON public.power_events
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage power_events"
ON public.power_events
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 4. Tighten Grants (Principle of Least Privilege)
-- Revoke existing grants to start fresh
REVOKE ALL ON public.event_registrations FROM authenticated;
REVOKE ALL ON public.power_events FROM authenticated;

-- Grant minimal necessary privileges to authenticated role
-- Members need SELECT on both. 
-- Admin functions in server functions use the authenticated client (context.supabase),
-- so they NEED INSERT/UPDATE/DELETE grants if they are to perform these operations.
-- The RLS policies created above ("Admins can manage...") will restrict these 
-- operations only to users with the 'admin' role.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_registrations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.power_events TO authenticated;

-- Ensure service_role keeps full access
GRANT ALL ON public.event_registrations TO service_role;
GRANT ALL ON public.power_events TO service_role;

-- 5. RPC Grants
-- Ensure authenticated users can execute registration/cancellation functions
GRANT EXECUTE ON FUNCTION public.register_for_power_event(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) TO authenticated;
