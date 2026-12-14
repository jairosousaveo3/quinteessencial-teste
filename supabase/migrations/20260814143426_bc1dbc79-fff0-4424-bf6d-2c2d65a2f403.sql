
-- This migration ensures a clean and safe removal of legacy ambassador objects,
-- especially focusing on correct function signatures and idempotent trigger removal.

-- 1. DROP LEGACY RPCs (Correct signatures as per 20260813230149)
DROP FUNCTION IF EXISTS public.approve_ambassador_request(uuid, numeric);
DROP FUNCTION IF EXISTS public.reject_ambassador_request(uuid, text);
DROP FUNCTION IF EXISTS public.update_ambassador_totals();
DROP FUNCTION IF EXISTS public.list_ambassador_requests_v2(int, int);
DROP FUNCTION IF EXISTS public.list_ambassador_sales_v2(int, int);

-- 2. SAFE TRIGGER DROP (Idempotent check to avoid failure if table is already gone)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'ambassador_sales') THEN
        DROP TRIGGER IF EXISTS on_ambassador_sale_change ON public.ambassador_sales;
    END IF;
END $$;

-- 3. DROP LEGACY TABLES (CASCADE for remaining dependencies)
DROP TABLE IF EXISTS public.ambassador_products CASCADE;
DROP TABLE IF EXISTS public.ambassador_sales CASCADE;
DROP TABLE IF EXISTS public.ambassador_requests CASCADE;
DROP TABLE IF EXISTS public.ambassadors CASCADE;
DROP TABLE IF EXISTS public.promotable_products CASCADE;

-- 4. DROP LEGACY ENUM
DROP TYPE IF EXISTS public.ambassador_request_status;
