-- Consultancy Access
CREATE TABLE public.consultancy_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    group_id UUID REFERENCES public.consultancy_groups(id) ON DELETE CASCADE NOT NULL,
    granted BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(member_id, group_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultancy_access TO authenticated;
GRANT ALL ON public.consultancy_access TO service_role;

ALTER TABLE public.consultancy_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can do everything on consultancy_access"
ON public.consultancy_access
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can see their own consultancy_access"
ON public.consultancy_access
FOR SELECT
TO authenticated
USING (auth.uid() = member_id);

-- Mentorship Individual Access
CREATE TABLE public.mentorship_individual_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    group_id UUID REFERENCES public.mentorship_individual_groups(id) ON DELETE CASCADE NOT NULL,
    granted BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(member_id, group_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_individual_access TO authenticated;
GRANT ALL ON public.mentorship_individual_access TO service_role;

ALTER TABLE public.mentorship_individual_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can do everything on mentorship_individual_access"
ON public.mentorship_individual_access
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can see their own mentorship_individual_access"
ON public.mentorship_individual_access
FOR SELECT
TO authenticated
USING (auth.uid() = member_id);

-- Extra Sessions Access
CREATE TABLE public.extra_session_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    session_id UUID REFERENCES public.extra_sessions(id) ON DELETE CASCADE NOT NULL,
    granted BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(member_id, session_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.extra_session_access TO authenticated;
GRANT ALL ON public.extra_session_access TO service_role;

ALTER TABLE public.extra_session_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can do everything on extra_session_access"
ON public.extra_session_access
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can see their own extra_session_access"
ON public.extra_session_access
FOR SELECT
TO authenticated
USING (auth.uid() = member_id);