-- Create consultancy_groups (similar to modules/mentorship_groups)
CREATE TABLE public.consultancy_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    position INTEGER DEFAULT 0,
    status TEXT DEFAULT 'published',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create consultancy_contents (the lessons/items within consultancy)
CREATE TABLE public.consultancy_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.consultancy_groups(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    drive_url TEXT,
    drive_file_id TEXT,
    preview_url TEXT,
    download_url TEXT,
    content_type TEXT DEFAULT 'video',
    duration_text TEXT,
    movie_url TEXT,
    movie_title TEXT,
    movie_note TEXT,
    position INTEGER DEFAULT 0,
    status TEXT DEFAULT 'published',
    allow_download BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create consultancy_attachments (materials)
CREATE TABLE public.consultancy_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID REFERENCES public.consultancy_contents(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    drive_url TEXT NOT NULL,
    drive_file_id TEXT,
    preview_url TEXT,
    download_url TEXT,
    kind TEXT DEFAULT 'pdf',
    position INTEGER DEFAULT 0,
    allow_download BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create consultancy_progress
CREATE TABLE public.consultancy_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    content_id UUID REFERENCES public.consultancy_contents(id) ON DELETE CASCADE,
    group_id UUID REFERENCES public.consultancy_groups(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'not_started',
    position_seconds INTEGER DEFAULT 0,
    completed_at TIMESTAMPTZ,
    last_seen_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, content_id)
);

-- Enable RLS
ALTER TABLE public.consultancy_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_progress ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_groups TO authenticated;
GRANT ALL ON public.consultancy_groups TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_contents TO authenticated;
GRANT ALL ON public.consultancy_contents TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_attachments TO authenticated;
GRANT ALL ON public.consultancy_attachments TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_progress TO authenticated;
GRANT ALL ON public.consultancy_progress TO service_role;

-- Policies
CREATE POLICY "Allow members to view published groups" ON public.consultancy_groups
    FOR SELECT TO authenticated USING (status = 'published' OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Allow members to view published contents" ON public.consultancy_contents
    FOR SELECT TO authenticated USING (status = 'published' OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Allow members to view attachments" ON public.consultancy_attachments
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can manage their own consultancy progress" ON public.consultancy_progress
    FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

