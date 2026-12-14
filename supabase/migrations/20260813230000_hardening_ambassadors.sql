-- 1. HARDENING RLS & GRANTS
DROP POLICY IF EXISTS "Public ranking view" ON public.ambassadors;
DROP POLICY IF EXISTS "Everyone can view ambassadors" ON public.ambassadors;
DROP POLICY IF EXISTS "Ambassadors can update their own profile" ON public.ambassadors;

CREATE POLICY "Ambassadors can view own profile" 
ON public.ambassadors FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Ambassadors can update their own profile" 
ON public.ambassadors FOR UPDATE
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Ambassadors can view their own sales" ON public.ambassador_sales;
DROP POLICY IF EXISTS "Admins can manage sales" ON public.ambassador_sales;

CREATE POLICY "Ambassadors can view own sales"
ON public.ambassador_sales FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.ambassadors 
        WHERE id = ambassador_sales.ambassador_id AND user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
);

-- Revoke direct mutations for members (admins use server functions with service_role)
REVOKE INSERT, UPDATE, DELETE ON public.ambassadors FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.ambassador_sales FROM authenticated;
GRANT ALL ON public.ambassadors TO service_role;
GRANT ALL ON public.ambassador_sales TO service_role;
GRANT SELECT ON public.ambassadors TO authenticated;
GRANT SELECT ON public.ambassador_sales TO authenticated;

-- 2. TRIGGER REFINEMENT
CREATE OR REPLACE FUNCTION public.update_ambassador_totals()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Recalculate totals for the affected ambassador(s)
    -- This is safer than incremental logic which often leads to drift
    
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        UPDATE public.ambassadors
        SET 
            total_sales = (
                SELECT COUNT(*) 
                FROM public.ambassador_sales 
                WHERE ambassador_id = NEW.ambassador_id AND sale_status = 'confirmed'
            ),
            total_commission = (
                SELECT COALESCE(SUM(commission_value), 0)
                FROM public.ambassador_sales 
                WHERE ambassador_id = NEW.ambassador_id AND sale_status = 'confirmed'
            ),
            updated_at = now()
        WHERE id = NEW.ambassador_id;
        
        -- If it was a move between ambassadors
        IF TG_OP = 'UPDATE' AND OLD.ambassador_id <> NEW.ambassador_id THEN
            UPDATE public.ambassadors
            SET 
                total_sales = (
                    SELECT COUNT(*) 
                    FROM public.ambassador_sales 
                    WHERE ambassador_id = OLD.ambassador_id AND sale_status = 'confirmed'
                ),
                total_commission = (
                    SELECT COALESCE(SUM(commission_value), 0)
                    FROM public.ambassador_sales 
                    WHERE ambassador_id = OLD.ambassador_id AND sale_status = 'confirmed'
                ),
                updated_at = now()
            WHERE id = OLD.ambassador_id;
        END IF;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.ambassadors
        SET 
            total_sales = (
                SELECT COUNT(*) 
                FROM public.ambassador_sales 
                WHERE ambassador_id = OLD.ambassador_id AND sale_status = 'confirmed'
            ),
            total_commission = (
                SELECT COALESCE(SUM(commission_value), 0)
                FROM public.ambassador_sales 
                WHERE ambassador_id = OLD.ambassador_id AND sale_status = 'confirmed'
            ),
            updated_at = now()
        WHERE id = OLD.ambassador_id;
    END IF;
    
    RETURN NULL;
END;
$function$;

-- 3. ENSURE UNIQUE user_id
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ambassadors_user_id_key') THEN
        ALTER TABLE public.ambassadors ADD CONSTRAINT ambassadors_user_id_key UNIQUE (user_id);
    END IF;
END $$;

