-- EVENTOS DO PODER: Core Tables

-- 1. Create power_events table
CREATE TABLE public.power_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    short_description TEXT,
    full_description TEXT,
    image_url TEXT,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    event_time TEXT,
    location TEXT,
    event_type TEXT CHECK (event_type IN ('presencial', 'online', 'hibrido')) NOT NULL DEFAULT 'presencial',
    event_link TEXT,
    registration_start TIMESTAMP WITH TIME ZONE,
    registration_end TIMESTAMP WITH TIME ZONE,
    participant_limit INTEGER,
    status TEXT CHECK (status IN ('active', 'blocked')) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- 2. Create event_registrations table
CREATE TABLE public.event_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES public.power_events(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    status TEXT CHECK (status IN ('registered', 'cancelled')) NOT NULL DEFAULT 'registered',
    registration_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
    cancellation_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE (event_id, user_id)
);

-- 3. Grants
GRANT SELECT ON public.power_events TO authenticated;
GRANT ALL ON public.power_events TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;

-- 4. RLS
ALTER TABLE public.power_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Policies for power_events
CREATE POLICY "Users can view active events"
ON public.power_events
FOR SELECT
TO authenticated
USING (deleted_at IS NULL);

-- Admin policy for power_events (using the existing has_role function if it exists)
-- Assuming has_role(auth.uid(), 'admin') is the standard check
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'has_role') THEN
        CREATE POLICY "Admins can manage power_events"
        ON public.power_events
        FOR ALL
        TO authenticated
        USING (public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;

-- Policies for event_registrations
CREATE POLICY "Users can view their own registrations"
ON public.event_registrations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can register themselves"
ON public.event_registrations
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own registration status"
ON public.event_registrations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Admin policy for registrations
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'has_role') THEN
        CREATE POLICY "Admins can view all registrations"
        ON public.event_registrations
        FOR SELECT
        TO authenticated
        USING (public.has_role(auth.uid(), 'admin'));

        CREATE POLICY "Admins can manage registrations"
        ON public.event_registrations
        FOR ALL
        TO authenticated
        USING (public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;

-- 5. Updated at trigger
CREATE TRIGGER on_power_events_updated
    BEFORE UPDATE ON public.power_events
    FOR EACH ROW
    EXECUTE PROCEDURE public.handle_updated_at();

CREATE TRIGGER on_event_registrations_updated
    BEFORE UPDATE ON public.event_registrations
    FOR EACH ROW
    EXECUTE PROCEDURE public.handle_updated_at();
