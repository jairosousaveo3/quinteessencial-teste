-- Migration: Hardening Power Events Security and Inscription Logic (V2)
-- Created: 2026-08-13
-- Description: Implement secure RPCs for event registration/cancellation and tighten RLS/Grants.

-- 1. Create Registration RPC
CREATE OR REPLACE FUNCTION public.register_for_power_event(p_event_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_event_status TEXT;
    v_event_date TIMESTAMP WITH TIME ZONE;
    v_reg_start TIMESTAMP WITH TIME ZONE;
    v_reg_end TIMESTAMP WITH TIME ZONE;
    v_participant_limit INTEGER;
    v_current_count INTEGER;
    v_existing_status TEXT;
BEGIN
    -- Validate User
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Lock the event row to prevent race conditions on participant_limit
    SELECT 
        status, 
        event_date, 
        registration_start, 
        registration_end, 
        participant_limit
    INTO 
        v_event_status, 
        v_event_date, 
        v_reg_start, 
        v_reg_end, 
        v_participant_limit
    FROM public.power_events
    WHERE id = p_event_id AND deleted_at IS NULL
    FOR UPDATE;

    -- Validate Event Existence
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Evento não encontrado';
    END IF;

    -- Validate Event Status
    IF v_event_status != 'active' THEN
        RAISE EXCEPTION 'Este evento está bloqueado ou indisponível';
    END IF;

    -- Validate Event Date
    IF v_event_date < now() THEN
        RAISE EXCEPTION 'Este evento já encerrou';
    END IF;

    -- Validate Registration Window
    IF v_reg_start IS NOT NULL AND now() < v_reg_start THEN
        RAISE EXCEPTION 'As inscrições ainda não começaram';
    END IF;

    IF v_reg_end IS NOT NULL AND now() > v_reg_end THEN
        RAISE EXCEPTION 'As inscrições para este evento foram encerradas';
    END IF;

    -- Check existing registration
    SELECT status INTO v_existing_status
    FROM public.event_registrations
    WHERE event_id = p_event_id AND user_id = v_user_id;

    IF FOUND AND v_existing_status = 'registered' THEN
        RAISE EXCEPTION 'Você já está inscrito neste evento';
    END IF;

    -- Validate Participant Limit
    IF v_participant_limit IS NOT NULL THEN
        SELECT COUNT(*) INTO v_current_count
        FROM public.event_registrations
        WHERE event_id = p_event_id AND status = 'registered';

        IF v_current_count >= v_participant_limit THEN
            RAISE EXCEPTION 'Vagas esgotadas para este evento';
        END IF;
    END IF;

    -- Perform Registration (UPSERT)
    INSERT INTO public.event_registrations (
        event_id, 
        user_id, 
        status, 
        registration_date, 
        cancellation_date, 
        updated_at
    )
    VALUES (
        p_event_id, 
        v_user_id, 
        'registered', 
        now(), 
        NULL, 
        now()
    )
    ON CONFLICT (event_id, user_id)
    DO UPDATE SET
        status = 'registered',
        registration_date = now(),
        cancellation_date = NULL,
        updated_at = now();
END;
$$;

-- 2. Create Cancellation RPC
CREATE OR REPLACE FUNCTION public.cancel_power_event_registration(p_event_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    UPDATE public.event_registrations
    SET 
        status = 'cancelled',
        cancellation_date = now(),
        updated_at = now()
    WHERE event_id = p_event_id 
      AND user_id = v_user_id
      AND status = 'registered';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Inscrição ativa não encontrada para este evento';
    END IF;
END;
$$;

-- 3. Revoke generic execution
REVOKE EXECUTE ON FUNCTION public.register_for_power_event(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.register_for_power_event(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_power_event_registration(UUID) TO authenticated;

-- 4. Tighten Policies for event_registrations
-- First, drop the conflicting ones found in previous migration or auto-gen
DROP POLICY IF EXISTS "Admins can manage registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can register themselves" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can update their own registration status" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can view all registrations" ON public.event_registrations;

-- Re-create correctly
CREATE POLICY "Admins can manage registrations"
ON public.event_registrations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- power_events
DROP POLICY IF EXISTS "Admins can manage power_events" ON public.power_events;
CREATE POLICY "Admins can manage power_events"
ON public.power_events
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Tighten Grants (Principle of Least Privilege)
-- Ensure only SELECT for members, ALL for admins via RLS
REVOKE ALL ON public.event_registrations FROM authenticated;
REVOKE ALL ON public.power_events FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_registrations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.power_events TO authenticated;

GRANT ALL ON public.event_registrations TO service_role;
GRANT ALL ON public.power_events TO service_role;
