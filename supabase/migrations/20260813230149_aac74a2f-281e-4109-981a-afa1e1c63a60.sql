-- 1. HARDENING RLS: Remove UPDATE direct grant for authenticated users on ambassadors
DROP POLICY IF EXISTS "Ambassadors can update their own profile" ON public.ambassadors;

-- 2. TRANSITIONAL RPC FOR AMBASSADOR REQUEST APPROVAL
CREATE OR REPLACE FUNCTION public.approve_ambassador_request(
    _request_id UUID,
    _commission_percentage NUMERIC DEFAULT 10
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_request RECORD;
    v_existing_amb_id UUID;
    v_admin_id UUID := auth.uid();
BEGIN
    -- Validate admin
    IF NOT public.has_role(v_admin_id, 'admin') THEN
        RAISE EXCEPTION 'Acesso negado. Apenas administradores podem aprovar solicitações.';
    END IF;

    -- Load and lock the request
    SELECT * INTO v_request
    FROM public.ambassador_requests
    WHERE id = _request_id
    FOR UPDATE;

    IF v_request IS NULL THEN
        RAISE EXCEPTION 'Solicitação não encontrada.';
    END IF;

    IF v_request.status <> 'pending' THEN
        RAISE EXCEPTION 'Esta solicitação já foi processada (Status: %).', v_request.status;
    END IF;

    -- Verify user doesn't have an ambassador profile already
    SELECT id INTO v_existing_amb_id
    FROM public.ambassadors
    WHERE user_id = v_request.user_id;

    IF v_existing_amb_id IS NOT NULL THEN
        -- If user already exists, just update the request to approved to stay consistent
        UPDATE public.ambassador_requests
        SET status = 'approved',
            updated_at = now()
        WHERE id = _request_id;
        
        RETURN jsonb_build_object('ok', true, 'message', 'Usuário já era embaixador, solicitação marcada como aprovada.');
    END IF;

    -- Create the ambassador profile
    INSERT INTO public.ambassadors (
        user_id,
        full_name,
        email,
        commission_percentage,
        status,
        created_at,
        updated_at
    ) VALUES (
        v_request.user_id,
        v_request.full_name,
        v_request.email,
        COALESCE(_commission_percentage, 10),
        'active',
        now(),
        now()
    );

    -- Update the request status
    UPDATE public.ambassador_requests
    SET status = 'approved',
        updated_at = now()
    WHERE id = _request_id;

    RETURN jsonb_build_object('ok', true);
END;
$$;

-- 3. TRANSITIONAL RPC FOR AMBASSADOR REQUEST REJECTION
CREATE OR REPLACE FUNCTION public.reject_ambassador_request(
    _request_id UUID,
    _reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
BEGIN
    -- Validate admin
    IF NOT public.has_role(v_admin_id, 'admin') THEN
        RAISE EXCEPTION 'Acesso negado. Apenas administradores podem rejeitar solicitações.';
    END IF;

    UPDATE public.ambassador_requests
    SET status = 'rejected',
        reason = _reason,
        updated_at = now()
    WHERE id = _request_id
    AND status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Solicitação não encontrada ou já processada.';
    END IF;

    RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.approve_ambassador_request(UUID, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_ambassador_request(UUID, TEXT) TO authenticated;

-- 4. INSERT POLICY HARDENING FOR ambassador_products
DROP POLICY IF EXISTS "Ambassadors can select products to promote" ON public.ambassador_products;
CREATE POLICY "Ambassadors can select products to promote"
ON public.ambassador_products FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.ambassadors
        WHERE id = ambassador_products.ambassador_id
        AND user_id = auth.uid()
        AND status = 'active'
    )
);
