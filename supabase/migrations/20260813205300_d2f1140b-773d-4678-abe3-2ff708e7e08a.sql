-- Migration: Security Hardening - Restricted EXECUTE on Power Event RPCs
-- Created: 2026-08-13
-- Description: Explicitly revoke PUBLIC execute permissions to satisfy security linter.

REVOKE EXECUTE ON FUNCTION public.register_for_power_event(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.register_for_power_event(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION public.register_for_power_event(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) TO service_role;
