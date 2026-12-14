-- Persistent state for bootstrap coordination
CREATE TABLE IF NOT EXISTS public.admin_bootstrap_state (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  status text NOT NULL DEFAULT 'idle'
    CHECK (status IN ('idle', 'in_progress', 'completed', 'failed')),
  attempt_id uuid,
  locked_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure only one row exists
INSERT INTO public.admin_bootstrap_state (id, status) 
VALUES (true, 'idle') 
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.admin_bootstrap_state ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON public.admin_bootstrap_state TO service_role;
REVOKE ALL ON public.admin_bootstrap_state FROM PUBLIC;
REVOKE ALL ON public.admin_bootstrap_state FROM anon, authenticated;

-- Function to claim bootstrap lease
CREATE OR REPLACE FUNCTION public.claim_admin_bootstrap(p_attempt_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_status text;
  v_locked_at timestamptz;
  v_admin_exists boolean;
BEGIN
  -- 1. Acquire row lock
  SELECT status, locked_at INTO v_current_status, v_locked_at
  FROM public.admin_bootstrap_state
  WHERE id = true
  FOR UPDATE;

  -- 2. Check if admin already exists
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'
  ) INTO v_admin_exists;

  IF v_admin_exists THEN
    UPDATE public.admin_bootstrap_state
    SET status = 'completed',
        completed_at = COALESCE(completed_at, now()),
        updated_at = now()
    WHERE id = true;
    RETURN false;
  END IF;

  -- 3. Check lease (5 minutes)
  IF v_current_status = 'in_progress' AND v_locked_at > (now() - interval '5 minutes') THEN
    RETURN false;
  END IF;

  -- 4. Claim lease
  UPDATE public.admin_bootstrap_state
  SET status = 'in_progress',
      attempt_id = p_attempt_id,
      locked_at = now(),
      updated_at = now()
  WHERE id = true;

  RETURN true;
END;
$$;

-- Function to complete bootstrap
CREATE OR REPLACE FUNCTION public.complete_admin_bootstrap(p_attempt_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'
  ) INTO v_admin_exists;

  IF NOT v_admin_exists THEN
    RETURN false;
  END IF;

  UPDATE public.admin_bootstrap_state
  SET status = 'completed',
      completed_at = now(),
      attempt_id = null,
      updated_at = now()
  WHERE id = true AND attempt_id = p_attempt_id;

  RETURN FOUND;
END;
$$;

-- Function to release/fail bootstrap
CREATE OR REPLACE FUNCTION public.release_admin_bootstrap(p_attempt_id uuid, p_mark_failed boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.admin_bootstrap_state
  SET status = CASE WHEN p_mark_failed THEN 'failed' ELSE 'idle' END,
      attempt_id = null,
      locked_at = NULL,
      updated_at = now()
  WHERE id = true AND attempt_id = p_attempt_id;
END;
$$;

-- Clean up old lock function
DROP FUNCTION IF EXISTS public.try_bootstrap_lock();

-- Secure EXECUTE grants
REVOKE ALL ON FUNCTION public.claim_admin_bootstrap(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.complete_admin_bootstrap(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.release_admin_bootstrap(uuid, boolean) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.claim_admin_bootstrap(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_admin_bootstrap(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_admin_bootstrap(uuid, boolean) TO service_role;
