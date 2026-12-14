-- Create ambassadors table
CREATE TABLE public.ambassadors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    photo_url TEXT,
    commission_percentage NUMERIC DEFAULT 0,
    total_sales INTEGER DEFAULT 0,
    total_commission NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create ambassador_sales table
CREATE TABLE public.ambassador_sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ambassador_id UUID REFERENCES public.ambassadors(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    sale_value NUMERIC NOT NULL,
    commission_value NUMERIC NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ambassadors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambassador_sales ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ambassadors TO authenticated;
GRANT ALL ON public.ambassadors TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ambassador_sales TO authenticated;
GRANT ALL ON public.ambassador_sales TO service_role;

-- Policies for ambassadors
CREATE POLICY "Admins can manage all ambassadors"
ON public.ambassadors
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Ambassadors can view their own record"
ON public.ambassadors
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policies for ambassador_sales
CREATE POLICY "Admins can manage all ambassador sales"
ON public.ambassador_sales
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Ambassadors can view their own sales"
ON public.ambassador_sales
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.ambassadors 
        WHERE id = ambassador_sales.ambassador_id 
        AND user_id = auth.uid()
    )
);

-- Trigger for total_sales and total_commission update
CREATE OR REPLACE FUNCTION public.update_ambassador_totals()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') AND (NEW.status = 'paid') THEN
        UPDATE public.ambassadors
        SET total_sales = total_sales + 1,
            total_commission = total_commission + NEW.commission_value
        WHERE id = NEW.ambassador_id;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF (OLD.status <> 'paid' AND NEW.status = 'paid') THEN
            UPDATE public.ambassadors
            SET total_sales = total_sales + 1,
                total_commission = total_commission + NEW.commission_value
            WHERE id = NEW.ambassador_id;
        ELSIF (OLD.status = 'paid' AND NEW.status <> 'paid') THEN
            UPDATE public.ambassadors
            SET total_sales = total_sales - 1,
                total_commission = total_commission - OLD.commission_value
            WHERE id = NEW.ambassador_id;
        END IF;
    ELSIF (TG_OP = 'DELETE') AND (OLD.status = 'paid') THEN
        UPDATE public.ambassadors
        SET total_sales = total_sales - 1,
            total_commission = total_commission - OLD.commission_value
        WHERE id = OLD.ambassador_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_ambassador_sale_change
AFTER INSERT OR UPDATE OR DELETE ON public.ambassador_sales
FOR EACH ROW EXECUTE FUNCTION public.update_ambassador_totals();
