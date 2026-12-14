-- Add missing columns to public.ambassadors
ALTER TABLE public.ambassadors ADD COLUMN IF NOT EXISTS whatsapp TEXT;
ALTER TABLE public.ambassadors ADD COLUMN IF NOT EXISTS cpf TEXT;

-- Add missing columns to public.ambassador_sales
-- Note: 'status' might already exist, but we need separate sale_status and commission_status
-- To be safe, let's rename 'status' to 'sale_status' if it exists and 'sale_status' doesn't
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ambassador_sales' AND column_name = 'status') AND 
       NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ambassador_sales' AND column_name = 'sale_status') THEN
        ALTER TABLE public.ambassador_sales RENAME COLUMN status TO sale_status;
    ELSIF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ambassador_sales' AND column_name = 'sale_status') THEN
        ALTER TABLE public.ambassador_sales ADD COLUMN sale_status TEXT DEFAULT 'pending';
    END IF;
END $$;

ALTER TABLE public.ambassador_sales ADD COLUMN IF NOT EXISTS commission_status TEXT DEFAULT 'pending';
ALTER TABLE public.ambassador_sales ADD COLUMN IF NOT EXISTS admin_notes TEXT;
ALTER TABLE public.ambassador_sales ADD COLUMN IF NOT EXISTS payment_date TIMESTAMPTZ;

-- Re-grant permissions in case new columns were added
GRANT ALL ON public.ambassadors TO authenticated;
GRANT ALL ON public.ambassadors TO service_role;
GRANT ALL ON public.ambassador_sales TO authenticated;
GRANT ALL ON public.ambassador_sales TO service_role;
