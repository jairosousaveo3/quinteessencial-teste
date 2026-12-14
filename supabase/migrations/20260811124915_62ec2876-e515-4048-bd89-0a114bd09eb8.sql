-- Remove mentorship requests and recordings tables
DROP TABLE IF EXISTS public.individual_mentorship_recordings CASCADE;
DROP TABLE IF EXISTS public.mentorship_requests CASCADE;

-- Remove consultancy requests and recordings tables
DROP TABLE IF EXISTS public.consultancy_recordings CASCADE;
DROP TABLE IF EXISTS public.consultancy_requests CASCADE;
