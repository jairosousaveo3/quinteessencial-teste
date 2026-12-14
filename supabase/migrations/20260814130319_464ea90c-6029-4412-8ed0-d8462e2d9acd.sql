-- Revoking public execute from get_daily_new_members_count
REVOKE EXECUTE ON FUNCTION public.get_daily_new_members_count(int) FROM public;
REVOKE EXECUTE ON FUNCTION public.get_daily_new_members_count(int) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_daily_new_members_count(int) FROM authenticated;

-- Restricting to service_role only (it's called via createServerFn which uses service_role client)
GRANT EXECUTE ON FUNCTION public.get_daily_new_members_count(int) TO service_role;
