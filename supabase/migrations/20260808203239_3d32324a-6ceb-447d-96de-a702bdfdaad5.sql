
-- Revoke PUBLIC execute first to be safe
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;

-- Explicitly grant to authenticated and service_role
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO service_role;

-- Ensure search_path is secure to avoid search_path attacks in SECURITY DEFINER functions
ALTER FUNCTION public.has_role(uuid, app_role) SET search_path = public;
