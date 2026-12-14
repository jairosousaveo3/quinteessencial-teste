-- Remove redundant and insecure INSERT policies for ambassador_products
DROP POLICY IF EXISTS "Ambassadors can insert their own products" ON public.ambassador_products;
DROP POLICY IF EXISTS "Ambassadors can select products to promote" ON public.ambassador_products;
DROP POLICY IF EXISTS "Active ambassadors can select products to promote" ON public.ambassador_products;

-- Create a single, secure INSERT policy that requires the ambassador to be ACTIVE
CREATE POLICY "Active ambassadors can select products to promote"
ON public.ambassador_products
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 
        FROM public.ambassadors a
        WHERE a.id = ambassador_products.ambassador_id
          AND a.user_id = auth.uid()
          AND a.status = 'active'
    )
);

-- Ensure the user-facing SELECT and DELETE policies are clear (they already check ownership)
-- "Ambassadors can view their own products" and "Ambassadors can delete their own products" 
-- already exist and correctly use user_id = auth.uid().
