CREATE TABLE IF NOT EXISTS public.mentorship_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    full_name text NOT NULL,
    email text NOT NULL,
    phone text,
    subject text NOT NULL,
    message text NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL
);

GRANT SELECT, INSERT, UPDATE ON public.mentorship_requests TO authenticated;
GRANT ALL ON public.mentorship_requests TO service_role;

ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.individual_mentorship_recordings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    request_id uuid REFERENCES public.mentorship_requests(id) ON DELETE SET NULL,
    title text NOT NULL,
    description text,
    drive_url text NOT NULL,
    drive_file_id text NOT NULL,
    preview_url text NOT NULL,
    download_url text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL
);

GRANT SELECT ON public.individual_mentorship_recordings TO authenticated;
GRANT ALL ON public.individual_mentorship_recordings TO service_role;

ALTER TABLE public.individual_mentorship_recordings ENABLE ROW LEVEL SECURITY;
