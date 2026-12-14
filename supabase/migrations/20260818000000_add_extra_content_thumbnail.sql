-- Add thumbnail_url to extra_session_contents if not exists
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'extra_session_contents' AND column_name = 'thumbnail_url') THEN
    ALTER TABLE public.extra_session_contents ADD COLUMN thumbnail_url TEXT;
  END IF;
END $$;
