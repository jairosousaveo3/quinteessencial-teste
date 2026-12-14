-- Create power_events table
CREATE TABLE public.power_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    event_date TIMESTAMPTZ NOT NULL,
    location TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create event_registrations table
CREATE TABLE public.event_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES public.power_events(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(event_id, user_id)
);

-- Grant permissions
GRANT SELECT ON public.power_events TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.power_events TO authenticated;
GRANT ALL ON public.power_events TO service_role;

GRANT SELECT, INSERT, DELETE ON public.event_registrations TO authenticated;
GRANT SELECT ON public.event_registrations TO anon;
GRANT ALL ON public.event_registrations TO service_role;

-- Enable RLS
ALTER TABLE public.power_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Policies for power_events
CREATE POLICY "Anyone can view events"
    ON public.power_events FOR SELECT
    USING (true);

CREATE POLICY "Admins can manage events"
    ON public.power_events FOR ALL
    TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Policies for event_registrations
CREATE POLICY "Anyone can view registrations"
    ON public.event_registrations FOR SELECT
    USING (true);

CREATE POLICY "Users can register themselves"
    ON public.event_registrations FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unregister themselves"
    ON public.event_registrations FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all registrations"
    ON public.event_registrations FOR ALL
    TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_power_events_updated_at
    BEFORE UPDATE ON public.power_events
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();
