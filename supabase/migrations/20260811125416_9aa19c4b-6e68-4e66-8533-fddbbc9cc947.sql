-- Tables for Consultancy Group (already exist but ensuring they are ready for "Course Catalog" style)
-- Table: consultancy_groups (Modules for Consultancy)
-- Table: consultancy_contents (Lessons for Consultancy)

-- Ensure consultancy_groups has catalog-related fields if not already there
ALTER TABLE public.consultancy_groups ADD COLUMN IF NOT EXISTS "price" text;
ALTER TABLE public.consultancy_groups ADD COLUMN IF NOT EXISTS "duration" text;
ALTER TABLE public.consultancy_groups ADD COLUMN IF NOT EXISTS "instructor" text;

-- Tables for Individual Mentorship (Mentoria Individual)
-- These were previously dropped or were request-based. Now we need "Course/Catalog" style.
CREATE TABLE IF NOT EXISTS public.mentorship_individual_groups (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    title text NOT NULL,
    description text,
    cover_image_url text,
    status text DEFAULT 'published'::text,
    position integer DEFAULT 0,
    price text,
    duration text,
    instructor text,
    created_at timestamp with time zone DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_individual_groups TO authenticated;
GRANT ALL ON public.mentorship_individual_groups TO service_role;
ALTER TABLE public.mentorship_individual_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all to authenticated for mentorship_individual_groups" ON public.mentorship_individual_groups FOR ALL TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.mentorship_individual_contents (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id uuid REFERENCES public.mentorship_individual_groups(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text,
    drive_url text NOT NULL,
    drive_file_id text,
    preview_url text,
    download_url text,
    content_type text NOT NULL,
    duration_text text,
    allow_download boolean DEFAULT true,
    status text DEFAULT 'published'::text,
    position integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_individual_contents TO authenticated;
GRANT ALL ON public.mentorship_individual_contents TO service_role;
ALTER TABLE public.mentorship_individual_contents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all to authenticated for mentorship_individual_contents" ON public.mentorship_individual_contents FOR ALL TO authenticated USING (true);

-- Progress table for Mentoria Individual
CREATE TABLE IF NOT EXISTS public.mentorship_individual_progress (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    content_id uuid REFERENCES public.mentorship_individual_contents(id) ON DELETE CASCADE,
    status text DEFAULT 'completed'::text,
    last_watched_at timestamp with time zone DEFAULT now(),
    UNIQUE(member_id, content_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_individual_progress TO authenticated;
GRANT ALL ON public.mentorship_individual_progress TO service_role;
ALTER TABLE public.mentorship_individual_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own progress in mentorship_individual" ON public.mentorship_individual_progress FOR ALL TO authenticated USING (auth.uid() = member_id);
