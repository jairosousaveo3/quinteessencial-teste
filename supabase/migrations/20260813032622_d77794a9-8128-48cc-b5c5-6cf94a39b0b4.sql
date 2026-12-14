-- We cannot 'alter table storage.objects' because we don't own it.
-- But we CAN create policies on it if they don't exist.
-- Note: Supabase usually manages the 'storage' schema RLS, 
-- but we can try to add ours for specific buckets.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Public Access for Content Bucket'
    ) THEN
        create policy "Public Access for Content Bucket" 
        on storage.objects for select 
        using (bucket_id = 'content');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND schemaname = 'storage' 
        AND policyname = 'Authenticated Insert for Content Bucket'
    ) THEN
        create policy "Authenticated Insert for Content Bucket" 
        on storage.objects for insert 
        to authenticated 
        with check (bucket_id = 'content');
    END IF;
END
$$;
