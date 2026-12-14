
-- Grant usage on public schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant access to user_roles table
GRANT SELECT ON public.user_roles TO authenticated;

-- Grant execution permission for has_role function
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;

-- Ensure profiles table is also accessible
GRANT SELECT ON public.profiles TO authenticated;

-- Check if app_role type exists (just in case)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
        CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
    END IF;
END
$$;
