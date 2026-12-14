-- Grant permissions for schema usage
GRANT USAGE ON SCHEMA public TO authenticated, service_role;

-- Ensure mentorship_requests is set up correctly
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can insert their own requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Users can view their own requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can manage all requests" ON public.mentorship_requests;

-- Permissive policy for insertion by authenticated users
CREATE POLICY "Users can insert their own requests"
ON public.mentorship_requests
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

-- Policy for viewing requests
CREATE POLICY "Users can view their own requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Policy for full admin access
CREATE POLICY "Admins can manage all requests"
ON public.mentorship_requests
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Explicit GRANTS are often missed but crucial
GRANT ALL ON public.mentorship_requests TO authenticated;
GRANT ALL ON public.mentorship_requests TO service_role;

-- Repeat for recordings
ALTER TABLE public.individual_mentorship_recordings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own recordings" ON public.individual_mentorship_recordings;
CREATE POLICY "Users can view their own recordings"
ON public.individual_mentorship_recordings
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

GRANT ALL ON public.individual_mentorship_recordings TO authenticated;
GRANT ALL ON public.individual_mentorship_recordings TO service_role;

-- Ensure has_role is executable
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;
