-- 1. Update claim_admin_bootstrap with stricter state machine rules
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

  -- Rule: Admin exists -> Always completed, refuse claim
  IF v_admin_exists THEN
    UPDATE public.admin_bootstrap_state
    SET status = 'completed',
        completed_at = COALESCE(completed_at, now()),
        updated_at = now()
    WHERE id = true;
    RETURN false;
  END IF;

  -- Rule: FAILED state -> Requires manual intervention, refuse claim
  IF v_current_status = 'failed' THEN
    RETURN false;
  END IF;

  -- Rule: COMPLETED state but no admin -> Inconsistency, requires manual check
  IF v_current_status = 'completed' THEN
    RETURN false;
  END IF;

  -- Rule: IN_PROGRESS and recent lease (< 5 mins) -> Busy, refuse claim
  IF v_current_status = 'in_progress' AND v_locked_at > (now() - interval '5 minutes') THEN
    RETURN false;
  END IF;

  -- Otherwise (idle OR expired in_progress) -> Claim allowed
  UPDATE public.admin_bootstrap_state
  SET status = 'in_progress',
      attempt_id = p_attempt_id,
      locked_at = now(),
      updated_at = now()
  WHERE id = true;

  RETURN true;
END;
$$;

-- 2. Create internal technical reset function
CREATE OR REPLACE FUNCTION public.reset_admin_bootstrap_state()
RETURNS void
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

  -- Reset only if no admin exists to prevent accidental override of a valid system
  IF v_admin_exists THEN
    RAISE EXCEPTION 'Cannot reset bootstrap state: administrator already exists.';
  END IF;

  UPDATE public.admin_bootstrap_state
  SET status = 'idle',
      attempt_id = null,
      locked_at = null,
      completed_at = null,
      updated_at = now()
  WHERE id = true;
END;
$$;

-- 3. Ensure secure execution grants
REVOKE ALL ON FUNCTION public.claim_admin_bootstrap(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reset_admin_bootstrap_state() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.claim_admin_bootstrap(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.reset_admin_bootstrap_state() TO service_role;
