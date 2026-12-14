-- 20260814002500_hardening_storage_buckets.sql
-- Auditoria e Blindagem do Supabase Storage (avatars e content)

-- 1. REVOGAÇÃO DE POLÍTICAS EXCESSIVAS / DUPLICADAS
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Insert for Content Bucket" ON storage.objects;
DROP POLICY IF EXISTS "Public Access for Content Bucket" ON storage.objects;

-- 2. HARDENING BUCKET: avatars
-- Objetivo: Apenas Admins fazem upload. Membros autenticados apenas lêem.
CREATE POLICY "Admins can upload avatars"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can update avatars"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can delete avatars"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Authenticated users can read avatars"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'avatars');

-- 3. HARDENING BUCKET: content
-- Objetivo: Apenas Admins fazem upload/gerenciamento. Membros autenticados apenas lêem.
CREATE POLICY "Admins can upload content files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'content'
  AND (public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can update content files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'content'
  AND (public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can delete content files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'content'
  AND (public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Authenticated users can read content files"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'content');

-- 4. REFORÇO NO BUCKET: module-covers (DIRECTORY SECURITY)
-- Garantir que o path 'directory/{auth.uid()}/' seja respeitado no update também
DROP POLICY IF EXISTS "members update own directory photos" ON storage.objects;
CREATE POLICY "members update own directory photos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'module-covers' 
  AND (storage.foldername(name))[1] = 'directory' 
  AND (storage.foldername(name))[2] = auth.uid()::text
  AND owner = auth.uid()
)
WITH CHECK (
  bucket_id = 'module-covers' 
  AND (storage.foldername(name))[1] = 'directory' 
  AND (storage.foldername(name))[2] = auth.uid()::text
  AND owner = auth.uid()
);
