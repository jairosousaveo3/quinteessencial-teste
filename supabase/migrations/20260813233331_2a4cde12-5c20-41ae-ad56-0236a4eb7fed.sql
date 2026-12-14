REVOKE ALL ON FUNCTION public.try_bootstrap_lock() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.try_bootstrap_lock() TO service_role;
