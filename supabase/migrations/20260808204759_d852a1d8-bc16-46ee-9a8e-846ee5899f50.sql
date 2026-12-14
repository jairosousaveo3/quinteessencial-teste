GRANT ALL ON public.mentorship_requests TO authenticated;
GRANT ALL ON public.mentorship_requests TO service_role;
GRANT ALL ON public.individual_mentorship_recordings TO authenticated;
GRANT ALL ON public.individual_mentorship_recordings TO service_role;

-- Ensure RLS doesn't block the server function which might be using context.supabase (which inherits the user's role/ID)
-- The current policy is: (auth.uid() = user_id)
-- Let's make sure the table has RLS enabled but also double check if we need to broaden it for the server function execution.
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.individual_mentorship_recordings ENABLE ROW LEVEL SECURITY;
