-- Function to acquire a temporary session lock for bootstrap
CREATE OR REPLACE FUNCTION public.try_bootstrap_lock()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- 777 is a random ID for bootstrap lock
  RETURN pg_try_advisory_xact_lock(777);
END;
$$;

GRANT EXECUTE ON FUNCTION public.try_bootstrap_lock() TO authenticated;
GRANT EXECUTE ON FUNCTION public.try_bootstrap_lock() TO service_role;
