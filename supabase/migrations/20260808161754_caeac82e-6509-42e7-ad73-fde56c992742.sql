-- Fix RLS for mentorship_requests
DO $$ 
BEGIN
    -- Enable RLS if not already enabled
    ALTER TABLE IF EXISTS public.mentorship_requests ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.individual_mentorship_recordings ENABLE ROW LEVEL SECURITY;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'mentorship_requests' AND policyname = 'Users can insert their own requests'
    ) THEN
        CREATE POLICY "Users can insert their own requests"
        ON public.mentorship_requests
        FOR INSERT
        TO authenticated
        WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'mentorship_requests' AND policyname = 'Users can view their own requests'
    ) THEN
        CREATE POLICY "Users can view their own requests"
        ON public.mentorship_requests
        FOR SELECT
        TO authenticated
        USING (auth.uid() = user_id);
    END IF;

    -- Fix RLS for individual_mentorship_recordings
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'individual_mentorship_recordings' AND policyname = 'Users can view their own recordings'
    ) THEN
        CREATE POLICY "Users can view their own recordings"
        ON public.individual_mentorship_recordings
        FOR SELECT
        TO authenticated
        USING (auth.uid() = user_id);
    END IF;
END $$;

-- Ensure GRANTS are correct (Supabase Data API needs these)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.individual_mentorship_recordings TO authenticated;
GRANT ALL ON public.mentorship_requests TO service_role;
GRANT ALL ON public.individual_mentorship_recordings TO service_role;

-- If profiles table or others are missing grants for authenticated users
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
