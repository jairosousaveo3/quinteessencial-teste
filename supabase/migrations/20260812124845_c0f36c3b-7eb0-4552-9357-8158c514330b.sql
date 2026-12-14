-- Rename user_id to member_id for consistency with other access tables
ALTER TABLE public.mentorship_progress RENAME COLUMN user_id TO member_id;

-- Ensure other columns match the requested schema if they differ
-- (last_watched_at instead of last_seen_at)
ALTER TABLE public.mentorship_progress RENAME COLUMN last_seen_at TO last_watched_at;

-- Add created_at if missing
ALTER TABLE public.mentorship_progress ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- Re-apply policies with correct column name
DROP POLICY IF EXISTS "Admins can manage progress" ON public.mentorship_progress;
DROP POLICY IF EXISTS "Members can manage their own progress" ON public.mentorship_progress;

CREATE POLICY "Admins can manage progress" ON public.mentorship_progress FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Members can manage their own progress" ON public.mentorship_progress FOR ALL TO authenticated USING (auth.uid() = member_id);
