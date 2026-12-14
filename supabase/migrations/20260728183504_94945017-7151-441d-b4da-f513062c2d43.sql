CREATE POLICY "members upload directory photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'module-covers' AND (storage.foldername(name))[1] = 'directory');

CREATE POLICY "members update own directory photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'module-covers' AND (storage.foldername(name))[1] = 'directory' AND owner = auth.uid())
WITH CHECK (bucket_id = 'module-covers' AND (storage.foldername(name))[1] = 'directory' AND owner = auth.uid());