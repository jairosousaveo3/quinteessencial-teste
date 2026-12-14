-- Comprehensive Security Hardening for PostgreSQL Functions
-- Target: SECURITY DEFINER functions and sensitive table grants

-- 1. Global Revoke (Safe Start)
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (
        SELECT p.proname, pg_get_function_identity_arguments(p.oid) as identity_args
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
    ) LOOP
        EXECUTE 'REVOKE ALL ON FUNCTION public.' || quote_ident(r.proname) || '(' || r.identity_args || ') FROM PUBLIC, anon, authenticated';
    END LOOP;
END $$;

-- 2. Grant service_role access to everything
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (
        SELECT p.proname, pg_get_function_identity_arguments(p.oid) as identity_args
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
    ) LOOP
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.' || quote_ident(r.proname) || '(' || r.identity_args || ') TO service_role';
    END LOOP;
END $$;

-- 3. Explicit Grants for Authenticated Users (Member Features)
GRANT EXECUTE ON FUNCTION public.register_for_power_event(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(uuid) TO authenticated;

-- 4. Explicit Grants for Authenticated Users (RLS Helpers)
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO authenticated;

-- 5. Hardening Table: admin_bootstrap_state
DROP POLICY IF EXISTS "Admins can view bootstrap state" ON public.admin_bootstrap_state;
CREATE POLICY "Admins can view bootstrap state"
ON public.admin_bootstrap_state
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Ensure no one else can even see it
REVOKE ALL ON public.admin_bootstrap_state FROM anon, authenticated;
GRANT SELECT ON public.admin_bootstrap_state TO authenticated;
GRANT ALL ON public.admin_bootstrap_state TO service_role;
