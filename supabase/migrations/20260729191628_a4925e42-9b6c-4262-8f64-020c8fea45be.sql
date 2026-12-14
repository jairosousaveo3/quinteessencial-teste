-- 1. SECURITY DEFINER function execute grants
REVOKE ALL ON FUNCTION public.grant_module_to_all_members() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_active(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active(uuid) TO authenticated;

-- 2. Restrict attachments admin policy to authenticated role
DROP POLICY IF EXISTS "attachments admin all" ON public.content_attachments;
CREATE POLICY "attachments admin all" ON public.content_attachments
  AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "attachments member select" ON public.content_attachments;
CREATE POLICY "attachments member select" ON public.content_attachments
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (
    is_active(auth.uid()) AND EXISTS (
      SELECT 1 FROM contents c
        JOIN modules m ON m.id = c.module_id
        JOIN member_module_access a ON a.module_id = c.module_id
      WHERE c.id = content_attachments.content_id
        AND c.status = 'published'::content_status
        AND m.status = 'published'::module_status
        AND a.member_id = auth.uid()
        AND a.granted = true
    )
  );

-- 3. Storage: bind directory photo uploads to the uploader's own folder
DROP POLICY IF EXISTS "members upload directory photos" ON storage.objects;
CREATE POLICY "members upload directory photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'module-covers'
    AND (storage.foldername(name))[1] = 'directory'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );