
-- Migration to definitively remove the legacy ambassador system
-- Preserving ambassador_module_settings

-- 1. Drop Triggers
DROP TRIGGER IF EXISTS on_ambassador_sale_change ON public.ambassador_sales;

-- 2. Drop Functions / RPCs
DROP FUNCTION IF EXISTS public.update_ambassador_totals();
DROP FUNCTION IF EXISTS public.approve_ambassador_request(uuid, text);
DROP FUNCTION IF EXISTS public.reject_ambassador_request(uuid, text);
DROP FUNCTION IF EXISTS public.list_ambassador_requests_v2();
DROP FUNCTION IF EXISTS public.list_ambassador_sales_v2();

-- 3. Drop Tables with CASCADE to handle foreign keys
DROP TABLE IF EXISTS public.ambassador_products CASCADE;
DROP TABLE IF EXISTS public.ambassador_sales CASCADE;
DROP TABLE IF EXISTS public.ambassador_requests CASCADE;
DROP TABLE IF EXISTS public.ambassadors CASCADE;
DROP TABLE IF EXISTS public.promotable_products CASCADE;

-- 4. Drop Custom Types
DROP TYPE IF EXISTS public.ambassador_request_status;
