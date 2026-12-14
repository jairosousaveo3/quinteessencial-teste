-- Add thumbnail_url to extra_session_contents
ALTER TABLE public.extra_session_contents ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
