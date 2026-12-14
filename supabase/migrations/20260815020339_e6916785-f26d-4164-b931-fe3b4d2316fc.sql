-- RLS for branding uploads in module-covers bucket
-- Allow developers to manage platform-branding/ folder

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Developers can manage platform branding logos'
    ) THEN
        CREATE POLICY "Developers can manage platform branding logos"
        ON storage.objects FOR ALL
        TO authenticated
        USING (
          bucket_id = 'module-covers' AND 
          (storage.foldername(name))[1] = 'platform-branding' AND
          public.has_role(auth.uid(), 'developer')
        )
        WITH CHECK (
          bucket_id = 'module-covers' AND 
          (storage.foldername(name))[1] = 'platform-branding' AND
          public.has_role(auth.uid(), 'developer')
        );
    END IF;
END $$;