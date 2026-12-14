ALTER TABLE public.mentorship_groups ADD COLUMN IF NOT EXISTS price TEXT;
ALTER TABLE public.mentorship_groups ADD COLUMN IF NOT EXISTS duration TEXT;

CREATE TABLE IF NOT EXISTS public.mentorship_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES public.mentorship_groups(id) ON DELETE CASCADE,
    granted BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(member_id, group_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_access TO authenticated;
GRANT ALL ON public.mentorship_access TO service_role;
ALTER TABLE public.mentorship_access ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'mentorship_access' AND policyname = 'Admins full access on mentorship_access') THEN
        CREATE POLICY "Admins full access on mentorship_access" ON public.mentorship_access
        FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'mentorship_access' AND policyname = 'Members can read their own mentorship_access') THEN
        CREATE POLICY "Members can read their own mentorship_access" ON public.mentorship_access
        FOR SELECT TO authenticated USING (auth.uid() = member_id);
    END IF;
END $$;
