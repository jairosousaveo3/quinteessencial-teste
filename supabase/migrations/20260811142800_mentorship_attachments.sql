-- 1. Table for Mentorship Individual Attachments
CREATE TABLE public.mentorship_individual_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL REFERENCES public.mentorship_individual_contents(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    drive_url TEXT NOT NULL,
    drive_file_id TEXT,
    preview_url TEXT,
    download_url TEXT,
    kind TEXT DEFAULT 'document',
    allow_download BOOLEAN DEFAULT true,
    position INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_individual_attachments TO authenticated;
GRANT ALL ON public.mentorship_individual_attachments TO service_role;

-- 3. RLS
ALTER TABLE public.mentorship_individual_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage mentorship attachments"
ON public.mentorship_individual_attachments
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can view mentorship attachments with access"
ON public.mentorship_individual_attachments
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.mentorship_individual_contents c
        JOIN public.mentorship_individual_access a ON a.group_id = c.group_id
        WHERE c.id = mentorship_individual_attachments.content_id
          AND a.member_id = auth.uid()
          AND a.granted = true
    ) OR public.has_role(auth.uid(), 'admin')
);
