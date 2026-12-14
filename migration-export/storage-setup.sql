-- storage-setup.sql
-- READ-ONLY snapshot of application storage configuration (buckets + policies).
-- Generated: 2026-08-26 19:38:15 UTC
-- No binary objects here (already in the data export package).
-- storage schema/tables are provided by Supabase; only app rows/policies are recreated.

-- ============ BUCKETS ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, null, null)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content', 'content', false, null, null)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- skipped (not an application bucket): database_export_22_08_26
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('module-covers', 'module-covers', false, null, null)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('platform-branding', 'platform-branding', false, null, null)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ============ STORAGE POLICIES ============
CREATE POLICY "Admins can delete avatars" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated
  USING (((bucket_id = 'avatars'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can delete content files" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated
  USING (((bucket_id = 'content'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can manage avatars" ON storage.objects AS PERMISSIVE FOR ALL TO authenticated
  USING (((bucket_id = 'avatars'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can update avatars" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((bucket_id = 'avatars'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can update content files" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((bucket_id = 'content'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can upload avatars" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'avatars'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can upload content files" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'content'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Authenticated users can read avatars" ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated
  USING ((bucket_id = 'avatars'::text));
CREATE POLICY "Authenticated users can read content files" ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated
  USING ((bucket_id = 'content'::text));
CREATE POLICY "Authenticated users can read module-covers" ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated
  USING ((bucket_id = 'module-covers'::text));
CREATE POLICY "Developer Delete Access platform-branding" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated
  USING (((bucket_id = 'platform-branding'::text) AND has_role(auth.uid(), 'developer'::app_role)));
CREATE POLICY "Developer Insert Access platform-branding" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'platform-branding'::text) AND has_role(auth.uid(), 'developer'::app_role)));
CREATE POLICY "Developer Update Access platform-branding" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((bucket_id = 'platform-branding'::text) AND has_role(auth.uid(), 'developer'::app_role)));
CREATE POLICY "Developers can manage platform branding logos" ON storage.objects AS PERMISSIVE FOR ALL TO authenticated
  USING (((bucket_id = 'module-covers'::text) AND ((storage.foldername(name))[1] = 'platform-branding'::text) AND has_role(auth.uid(), 'developer'::app_role)))
  WITH CHECK (((bucket_id = 'module-covers'::text) AND ((storage.foldername(name))[1] = 'platform-branding'::text) AND has_role(auth.uid(), 'developer'::app_role)));
CREATE POLICY "members delete own directory photos" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated
  USING (((bucket_id = 'module-covers'::text) AND ((storage.foldername(name))[1] = 'directory'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (owner = auth.uid())));
CREATE POLICY "members update own directory photos" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((bucket_id = 'module-covers'::text) AND ((storage.foldername(name))[1] = 'directory'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (owner = auth.uid())))
  WITH CHECK (((bucket_id = 'module-covers'::text) AND ((storage.foldername(name))[1] = 'directory'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (owner = auth.uid())));
CREATE POLICY "members upload directory photos" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'module-covers'::text) AND ((storage.foldername(name))[1] = 'directory'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text)));
CREATE POLICY "module-covers delete admin" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated
  USING (((bucket_id = 'module-covers'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "module-covers insert admin" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'module-covers'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "module-covers read authenticated" ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated
  USING ((bucket_id = 'module-covers'::text));
CREATE POLICY "module-covers update admin" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((bucket_id = 'module-covers'::text) AND has_role(auth.uid(), 'admin'::app_role)));
