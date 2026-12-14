-- Migration: Final Security Tightening - Revoking PUBLIC execution on secure RPCs
-- Created: 2026-08-13
-- Description: Explicitly ensure PUBLIC cannot execute the new RPCs to satisfy the linter.

REVOKE ALL ON FUNCTION public.register_for_power_event(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_power_event_registration(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.register_for_power_event(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION public.register_for_power_event(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) TO service_role;
