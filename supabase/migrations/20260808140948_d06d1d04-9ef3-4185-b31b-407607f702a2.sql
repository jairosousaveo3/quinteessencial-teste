-- 1. Create Mentorship Tables
CREATE TABLE public.mentorship_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    status TEXT NOT NULL DEFAULT 'published',
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE public.mentorship_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.mentorship_groups(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    drive_url TEXT NOT NULL,
    drive_file_id TEXT,
    preview_url TEXT,
    download_url TEXT,
    content_type TEXT NOT NULL,
    duration_text TEXT,
    movie_url TEXT,
    movie_title TEXT,
    movie_note TEXT,
    allow_download BOOLEAN DEFAULT true NOT NULL,
    status TEXT NOT NULL DEFAULT 'published',
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE public.mentorship_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID REFERENCES public.mentorship_contents(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    drive_url TEXT NOT NULL,
    drive_file_id TEXT,
    preview_url TEXT,
    download_url TEXT,
    kind TEXT NOT NULL,
    allow_download BOOLEAN DEFAULT true NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE public.mentorship_progress (
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content_id UUID REFERENCES public.mentorship_contents(id) ON DELETE CASCADE NOT NULL,
    group_id UUID REFERENCES public.mentorship_groups(id) ON DELETE CASCADE NOT NULL,
    status TEXT NOT NULL DEFAULT 'in_progress',
    position_seconds INTEGER DEFAULT 0 NOT NULL,
    last_seen_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    completed_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, content_id)
);

-- 2. Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_groups TO authenticated;
GRANT ALL ON public.mentorship_groups TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_contents TO authenticated;
GRANT ALL ON public.mentorship_contents TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_attachments TO authenticated;
GRANT ALL ON public.mentorship_attachments TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_progress TO authenticated;
GRANT ALL ON public.mentorship_progress TO service_role;

-- 3. RLS
ALTER TABLE public.mentorship_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_progress ENABLE ROW LEVEL SECURITY;

-- Policies for Groups
CREATE POLICY "Public groups are viewable by authenticated" ON public.mentorship_groups
    FOR SELECT TO authenticated USING (status = 'published' OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage groups" ON public.mentorship_groups
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Policies for Contents
CREATE POLICY "Public contents are viewable by authenticated" ON public.mentorship_contents
    FOR SELECT TO authenticated USING (status = 'published' OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage contents" ON public.mentorship_contents
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Policies for Attachments
CREATE POLICY "Attachments are viewable by authenticated" ON public.mentorship_attachments
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage attachments" ON public.mentorship_attachments
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Policies for Progress
CREATE POLICY "Users can manage their own mentorship progress" ON public.mentorship_progress
    FOR ALL TO authenticated USING (auth.uid() = user_id);
