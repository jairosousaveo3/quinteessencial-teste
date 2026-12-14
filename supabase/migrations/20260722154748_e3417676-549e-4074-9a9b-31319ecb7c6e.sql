
CREATE TABLE public.content_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id uuid NOT NULL REFERENCES public.contents(id) ON DELETE CASCADE,
  title text NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text NOT NULL,
  preview_url text NOT NULL,
  download_url text NOT NULL,
  kind text NOT NULL DEFAULT 'document',
  allow_download boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_attachments TO authenticated;
GRANT ALL ON public.content_attachments TO service_role;

ALTER TABLE public.content_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "attachments admin all" ON public.content_attachments
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "attachments member select" ON public.content_attachments
  FOR SELECT USING (
    is_active(auth.uid()) AND EXISTS (
      SELECT 1 FROM public.contents c
      JOIN public.modules m ON m.id = c.module_id
      JOIN public.member_module_access a ON a.module_id = c.module_id
      WHERE c.id = content_attachments.content_id
        AND c.status = 'published'::content_status
        AND m.status = 'published'::module_status
        AND a.member_id = auth.uid()
        AND a.granted = true
    )
  );

CREATE INDEX idx_content_attachments_content ON public.content_attachments(content_id, position);

CREATE TRIGGER update_content_attachments_updated_at
  BEFORE UPDATE ON public.content_attachments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
