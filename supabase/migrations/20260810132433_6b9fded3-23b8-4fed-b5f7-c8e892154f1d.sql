-- Switching RLS functions to SECURITY INVOKER to resolve linter warnings.
-- These functions do not need SECURITY DEFINER because they query tables 
-- (user_roles, profiles) where the authenticated user already has SELECT access 
-- via their own RLS policies.

-- 1. has_role function
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- 2. is_active function
CREATE OR REPLACE FUNCTION public.is_active(_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND status = 'active');
$$;

-- Revoke and grant just to be explicit, though INVOKER follows session rights.
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_active(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO authenticated, service_role;
