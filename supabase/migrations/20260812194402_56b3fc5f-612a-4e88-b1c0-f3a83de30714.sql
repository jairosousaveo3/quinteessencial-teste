-- Ensure the ambassador_request_status enum exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ambassador_request_status') THEN
        CREATE TYPE public.ambassador_request_status AS ENUM ('pending', 'approved', 'rejected');
    END IF;
END $$;

-- Table for Ambassadors (linked to profiles/users)
CREATE TABLE IF NOT EXISTS public.ambassadors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    photo_url TEXT,
    whatsapp TEXT,
    cpf TEXT,
    status TEXT DEFAULT 'active', -- 'active', 'inactive'
    commission_percentage DECIMAL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id)
);

-- Table for Products that can be promoted
CREATE TABLE IF NOT EXISTS public.promotable_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    price DECIMAL NOT NULL,
    commission_type TEXT DEFAULT 'percentage', -- 'percentage', 'fixed'
    commission_value DECIMAL NOT NULL,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Table for Ambassador Sales
CREATE TABLE IF NOT EXISTS public.ambassador_sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ambassador_id UUID NOT NULL REFERENCES public.ambassadors(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.promotable_products(id) ON DELETE CASCADE,
    customer_name TEXT,
    customer_email TEXT,
    sale_value DECIMAL NOT NULL,
    commission_value DECIMAL NOT NULL,
    sale_status TEXT DEFAULT 'pending', -- 'pending', 'confirmed', 'cancelled'
    commission_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'paid'
    payment_date TIMESTAMPTZ,
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Grant Access
GRANT SELECT ON public.ambassadors TO authenticated;
GRANT SELECT ON public.promotable_products TO authenticated;
GRANT SELECT ON public.ambassador_sales TO authenticated;

GRANT ALL ON public.ambassadors TO service_role;
GRANT ALL ON public.promotable_products TO service_role;
GRANT ALL ON public.ambassador_sales TO service_role;

-- Enable RLS
ALTER TABLE public.ambassadors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotable_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambassador_sales ENABLE ROW LEVEL SECURITY;

-- Clean up existing policies if any to avoid conflicts
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Ambassadors can view themselves" ON public.ambassadors;
    DROP POLICY IF EXISTS "Public ranking view" ON public.ambassadors;
    DROP POLICY IF EXISTS "Everyone can see active products" ON public.promotable_products;
    DROP POLICY IF EXISTS "Ambassadors can view their own sales" ON public.ambassador_sales;
    DROP POLICY IF EXISTS "Admins can manage ambassadors" ON public.ambassadors;
    DROP POLICY IF EXISTS "Admins can manage products" ON public.promotable_products;
    DROP POLICY IF EXISTS "Admins can manage sales" ON public.ambassador_sales;
END $$;

-- Policies for Ambassadors
CREATE POLICY "Ambassadors can view themselves" ON public.ambassadors
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Public ranking view" ON public.ambassadors
    FOR SELECT TO authenticated USING (true); 

-- Policies for Products
CREATE POLICY "Everyone can see active products" ON public.promotable_products
    FOR SELECT TO authenticated USING (status = 'active');

-- Policies for Sales
CREATE POLICY "Ambassadors can view their own sales" ON public.ambassador_sales
    FOR SELECT TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.ambassadors 
            WHERE id = ambassador_sales.ambassador_id AND user_id = auth.uid()
        )
    );

-- Admin Policies
CREATE POLICY "Admins can manage ambassadors" ON public.ambassadors
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage products" ON public.promotable_products
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage sales" ON public.ambassador_sales
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
