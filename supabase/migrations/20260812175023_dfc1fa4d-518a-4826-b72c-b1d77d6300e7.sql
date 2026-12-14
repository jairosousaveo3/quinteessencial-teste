
DO $$
BEGIN
    -- Policy for public read access (even if bucket is private, we allow it for 'avatars' bucket specifically)
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Access' AND tablename = 'objects' AND schemaname = 'storage') THEN
        CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
    END IF;

    -- Policy for authenticated users to upload
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Authenticated users can upload avatars' AND tablename = 'objects' AND schemaname = 'storage') THEN
        CREATE POLICY "Authenticated users can upload avatars" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');
    END IF;

    -- Policy for admins to manage
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admins can manage avatars' AND tablename = 'objects' AND schemaname = 'storage') THEN
        CREATE POLICY "Admins can manage avatars" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'avatars' AND public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;
