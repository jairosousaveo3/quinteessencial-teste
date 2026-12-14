REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;

REVOKE EXECUTE ON FUNCTION public.is_active(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_active(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO service_role;
