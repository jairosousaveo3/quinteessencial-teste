DROP POLICY IF EXISTS "Users can insert their own requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Users can view their own requests" ON public.mentorship_requests;

CREATE POLICY "Users can insert their own requests"
ON public.mentorship_requests
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Users can view their own requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

GRANT ALL ON public.mentorship_requests TO authenticated;
GRANT ALL ON public.mentorship_requests TO service_role;
GRANT ALL ON public.individual_mentorship_recordings TO authenticated;
GRANT ALL ON public.individual_mentorship_recordings TO service_role;
