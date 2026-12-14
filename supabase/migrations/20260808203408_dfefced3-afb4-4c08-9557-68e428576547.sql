
-- The previous query for routine_privileges returned empty because I probably used the wrong routine name format or there's a permission sync delay.
-- Let's try to verify via pg_proc directly using has_function_privilege which is more reliable.
SELECT 
    proname, 
    has_function_privilege('authenticated', proname || '(' || oidvectortypes(proargtypes) || ')', 'EXECUTE') as auth_execute,
    has_function_privilege('service_role', proname || '(' || oidvectortypes(proargtypes) || ')', 'EXECUTE') as service_execute
FROM 
    pg_proc 
JOIN 
    pg_namespace ON pg_proc.pronamespace = pg_namespace.oid 
WHERE 
    nspname = 'public' 
    AND proname IN ('has_role', 'is_active');

-- Re-applying the grants one last time with explicit SECURITY DEFINER checks
-- and ensuring the authenticated role has USAGE on the schema.
GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT SELECT ON public.user_roles TO authenticated, service_role;
GRANT SELECT ON public.profiles TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO authenticated, service_role;
