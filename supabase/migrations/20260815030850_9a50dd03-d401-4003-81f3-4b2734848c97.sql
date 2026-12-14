-- Remove a policy de leitura pública se ela existir
DROP POLICY IF EXISTS "Public Read Access platform-branding" ON storage.objects;

-- Garante que as policies de escrita para developer existem
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Developer Insert Access platform-branding' AND tablename = 'objects' AND schemaname = 'storage') THEN
        CREATE POLICY "Developer Insert Access platform-branding" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'platform-branding' AND (public.has_role(auth.uid(), 'developer')));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Developer Update Access platform-branding' AND tablename = 'objects' AND schemaname = 'storage') THEN
        CREATE POLICY "Developer Update Access platform-branding" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'platform-branding' AND (public.has_role(auth.uid(), 'developer')));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Developer Delete Access platform-branding' AND tablename = 'objects' AND schemaname = 'storage') THEN
        CREATE POLICY "Developer Delete Access platform-branding" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'platform-branding' AND (public.has_role(auth.uid(), 'developer')));
    END IF;
END
$$;
