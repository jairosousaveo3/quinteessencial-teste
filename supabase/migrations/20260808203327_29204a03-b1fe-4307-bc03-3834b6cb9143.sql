
-- Grant execution on is_active function
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO service_role;

-- Secure search_path for is_active
ALTER FUNCTION public.is_active(uuid) SET search_path = public;

-- Also verify we have all the roles needed in the enum
-- In case some were missing or different
DO $$
BEGIN
    -- This is just to ensure we know what roles we are dealing with
    -- The app uses 'admin', 'moderator', 'user' usually
END
$$;
