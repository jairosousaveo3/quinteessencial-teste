
CREATE TABLE public.ambassador_products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ambassador_id uuid REFERENCES public.ambassadors(id) ON DELETE CASCADE,
    product_id uuid NOT NULL,
    product_type text NOT NULL, -- 'module', 'consultancy', 'mentorship'
    created_at timestamptz DEFAULT now(),
    UNIQUE(ambassador_id, product_id, product_type)
);

GRANT SELECT, INSERT, DELETE ON public.ambassador_products TO authenticated;
GRANT ALL ON public.ambassador_products TO service_role;

ALTER TABLE public.ambassador_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ambassadors can view their own products"
ON public.ambassador_products
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.ambassadors 
        WHERE id = ambassador_products.ambassador_id 
        AND user_id = auth.uid()
    )
    OR
    public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Ambassadors can insert their own products"
ON public.ambassador_products
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.ambassadors 
        WHERE id = ambassador_id 
        AND user_id = auth.uid()
    )
);

CREATE POLICY "Ambassadors can delete their own products"
ON public.ambassador_products
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.ambassadors 
        WHERE id = ambassador_id 
        AND user_id = auth.uid()
    )
);
