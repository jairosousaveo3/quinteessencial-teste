ALTER TABLE public.contents
  ADD COLUMN IF NOT EXISTS movie_url text,
  ADD COLUMN IF NOT EXISTS movie_title text,
  ADD COLUMN IF NOT EXISTS movie_note text;