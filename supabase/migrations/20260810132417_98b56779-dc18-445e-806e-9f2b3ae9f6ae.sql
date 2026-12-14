-- Final check and cleanup for SECURITY DEFINER functions
-- Explicitly revoking all execute privileges from public and then selectively regranting.

DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (
        SELECT proname, oidvectortypes(proargtypes) as args
        FROM pg_proc 
        JOIN pg_namespace ON pg_proc.pronamespace = pg_namespace.oid 
        WHERE nspname = 'public' AND prosecdef = true
    ) LOOP
        EXECUTE 'REVOKE ALL ON FUNCTION public.' || r.proname || '(' || r.args || ') FROM PUBLIC, anon, authenticated';
        
        -- Regrant to authenticated ONLY for functions used in RLS
        IF r.proname IN ('has_role', 'is_active') THEN
            EXECUTE 'GRANT EXECUTE ON FUNCTION public.' || r.proname || '(' || r.args || ') TO authenticated';
        END IF;
        
        -- Always grant to service_role
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.' || r.proname || '(' || r.args || ') TO service_role';
    END LOOP;
END $$;
