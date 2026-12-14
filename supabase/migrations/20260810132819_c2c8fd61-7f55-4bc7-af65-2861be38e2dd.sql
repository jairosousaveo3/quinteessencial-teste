-- 1. Create consultancy_requests table
CREATE TABLE IF NOT EXISTS public.consultancy_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Grant privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_requests TO authenticated;
GRANT ALL ON public.consultancy_requests TO service_role;

-- 3. Enable RLS
ALTER TABLE public.consultancy_requests ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies
DROP POLICY IF EXISTS "Users can view their own consultancy requests" ON public.consultancy_requests;
CREATE POLICY "Users can view their own consultancy requests" 
    ON public.consultancy_requests FOR SELECT TO authenticated 
    USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can insert their own consultancy requests" ON public.consultancy_requests;
CREATE POLICY "Users can insert their own consultancy requests" 
    ON public.consultancy_requests FOR INSERT TO authenticated 
    WITH CHECK (auth.uid() = user_id);

-- 5. Create consultancy_recordings table
CREATE TABLE IF NOT EXISTS public.consultancy_recordings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.consultancy_requests(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    drive_url TEXT NOT NULL,
    drive_file_id TEXT NOT NULL,
    preview_url TEXT NOT NULL,
    download_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Grant privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_recordings TO authenticated;
GRANT ALL ON public.consultancy_recordings TO service_role;

-- 7. Enable RLS
ALTER TABLE public.consultancy_recordings ENABLE ROW LEVEL SECURITY;

-- 8. Create RLS policies
DROP POLICY IF EXISTS "Users can view their own consultancy recordings" ON public.consultancy_recordings;
CREATE POLICY "Users can view their own consultancy recordings" 
    ON public.consultancy_recordings FOR SELECT TO authenticated 
    USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
