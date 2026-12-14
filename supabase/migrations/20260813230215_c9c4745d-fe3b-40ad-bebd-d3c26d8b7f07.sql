-- Revoke public access from SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.approve_ambassador_request(UUID, NUMERIC) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reject_ambassador_request(UUID, TEXT) FROM PUBLIC;

-- Re-grant to authenticated only (prevents anon access)
GRANT EXECUTE ON FUNCTION public.approve_ambassador_request(UUID, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_ambassador_request(UUID, TEXT) TO authenticated;

-- Also fix other SD functions from previous turn if they were flagged
-- update_ambassador_totals is a trigger, normally executed as the table owner (service_role context usually)
-- but good to be explicit
REVOKE EXECUTE ON FUNCTION public.update_ambassador_totals() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_ambassador_totals() TO service_role;
