CREATE TABLE public.extra_sessions (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text default '',
    cover_image_url text,
    status text not null default 'published',
    position integer not null default 0,
    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now()
);

CREATE TABLE public.extra_session_contents (
    id uuid primary key default gen_random_uuid(),
    session_id uuid references public.extra_sessions(id) on delete cascade not null,
    title text not null,
    description text default '',
    drive_url text not null,
    drive_file_id text not null,
    preview_url text not null,
    download_url text not null,
    content_type text not null,
    duration_text text,
    movie_url text,
    movie_title text,
    movie_note text,
    allow_download boolean default true,
    status text not null default 'published',
    position integer not null default 0,
    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now()
);

CREATE TABLE public.extra_session_attachments (
    id uuid primary key default gen_random_uuid(),
    content_id uuid references public.extra_session_contents(id) on delete cascade not null,
    title text not null,
    drive_url text not null,
    drive_file_id text not null,
    preview_url text not null,
    download_url text not null,
    kind text not null default 'document',
    allow_download boolean default true,
    position integer not null default 0,
    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.extra_sessions TO authenticated;
GRANT ALL ON public.extra_sessions TO service_role;
GRANT SELECT ON public.extra_sessions TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.extra_session_contents TO authenticated;
GRANT ALL ON public.extra_session_contents TO service_role;
GRANT SELECT ON public.extra_session_contents TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.extra_session_attachments TO authenticated;
GRANT ALL ON public.extra_session_attachments TO service_role;
GRANT SELECT ON public.extra_session_attachments TO anon;

ALTER TABLE public.extra_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_session_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_session_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read extra_sessions" ON public.extra_sessions FOR SELECT USING (true);
CREATE POLICY "Admins can manage extra_sessions" ON public.extra_sessions 
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public read extra_session_contents" ON public.extra_session_contents FOR SELECT USING (true);
CREATE POLICY "Admins can manage extra_session_contents" ON public.extra_session_contents 
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public read extra_session_attachments" ON public.extra_session_attachments FOR SELECT USING (true);
CREATE POLICY "Admins can manage extra_session_attachments" ON public.extra_session_attachments 
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));