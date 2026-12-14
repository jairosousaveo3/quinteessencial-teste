-- Fix for SECURITY DEFINER functions being executable by authenticated users
-- The Supabase Linter (0029) warns that SECURITY DEFINER functions are callable by signed-in users by default.
-- We should revoke EXECUTE from PUBLIC/authenticated and only grant it where strictly necessary, 
-- or switch to SECURITY INVOKER where the context allows.

-- 1. has_role function
-- Used in RLS policies, so it needs to be callable by authenticated users.
-- We keep it as SECURITY DEFINER to avoid recursion in policies but restrict access.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;

-- 2. is_active function
-- Used in RLS policies.
REVOKE EXECUTE ON FUNCTION public.is_active(uuid) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO service_role;

-- 3. update_updated_at_column
-- This is a trigger function. Only the system/postgres needs to execute it.
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column() TO service_role;

-- 4. handle_new_user
-- Trigger function for auth.users -> public.profiles.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- 5. grant_module_to_all_members
-- Trigger function for public.modules.
REVOKE EXECUTE ON FUNCTION public.grant_module_to_all_members() FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_module_to_all_members() TO service_role;
