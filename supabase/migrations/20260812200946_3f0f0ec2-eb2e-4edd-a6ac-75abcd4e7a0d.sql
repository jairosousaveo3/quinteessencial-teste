CREATE OR REPLACE FUNCTION public.update_ambassador_totals()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Fix: Use sale_status instead of status as the column was renamed/created differently
    IF (TG_OP = 'INSERT') AND (NEW.sale_status = 'paid') THEN
        UPDATE public.ambassadors
        SET total_sales = COALESCE(total_sales, 0) + 1,
            total_commission = COALESCE(total_commission, 0) + NEW.commission_value
        WHERE id = NEW.ambassador_id;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF (COALESCE(OLD.sale_status, '') <> 'paid' AND NEW.sale_status = 'paid') THEN
            UPDATE public.ambassadors
            SET total_sales = COALESCE(total_sales, 0) + 1,
                total_commission = COALESCE(total_commission, 0) + NEW.commission_value
            WHERE id = NEW.ambassador_id;
        ELSIF (COALESCE(OLD.sale_status, '') = 'paid' AND NEW.sale_status <> 'paid') THEN
            UPDATE public.ambassadors
            SET total_sales = GREATEST(0, COALESCE(total_sales, 0) - 1),
                total_commission = GREATEST(0, COALESCE(total_commission, 0) - OLD.commission_value)
            WHERE id = NEW.ambassador_id;
        END IF;
    ELSIF (TG_OP = 'DELETE') AND (OLD.sale_status = 'paid') THEN
        UPDATE public.ambassadors
        SET total_sales = GREATEST(0, COALESCE(total_sales, 0) - 1),
            total_commission = GREATEST(0, COALESCE(total_commission, 0) - OLD.commission_value)
        WHERE id = OLD.ambassador_id;
    END IF;
    RETURN NULL;
END;
$function$;