-- Migration de sincronização de bucket (restaurada)
-- Esta migration foi aplicada remotamente para garantir o estado do bucket platform-branding

INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-branding', 'platform-branding', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Developer access policies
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
