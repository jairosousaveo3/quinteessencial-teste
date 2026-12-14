-- Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-branding', 'platform-branding', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Policies for platform-branding bucket

-- 1. Developer Insert Access
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Developer Insert Access platform-branding'
    ) THEN
        CREATE POLICY "Developer Insert Access platform-branding"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (
            bucket_id = 'platform-branding' AND
            (public.has_role(auth.uid(), 'developer'))
        );
    END IF;
END
 $$;

-- 2. Developer Update Access
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Developer Update Access platform-branding'
    ) THEN
        CREATE POLICY "Developer Update Access platform-branding"
        ON storage.objects FOR UPDATE
        TO authenticated
        USING (
            bucket_id = 'platform-branding' AND
            (public.has_role(auth.uid(), 'developer'))
        );
    END IF;
END
 $$;

-- 3. Developer Delete Access
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Developer Delete Access platform-branding'
    ) THEN
        CREATE POLICY "Developer Delete Access platform-branding"
        ON storage.objects FOR DELETE
        TO authenticated
        USING (
            bucket_id = 'platform-branding' AND
            (public.has_role(auth.uid(), 'developer'))
        );
    END IF;
END
 $$;
