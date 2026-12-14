CREATE OR REPLACE FUNCTION public.get_daily_new_members_count(days_limit int DEFAULT 30)
RETURNS TABLE (
    day date,
    count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH date_series AS (
        SELECT generate_series(
            current_date - (days_limit - 1) * interval '1 day',
            current_date,
            interval '1 day'
        )::date AS d
    )
    SELECT
        ds.d as day,
        count(p.id) as count
    FROM date_series ds
    LEFT JOIN profiles p ON p.created_at::date = ds.d
    GROUP BY ds.d
    ORDER BY ds.d ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_daily_new_members_count(int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_daily_new_members_count(int) TO service_role;
