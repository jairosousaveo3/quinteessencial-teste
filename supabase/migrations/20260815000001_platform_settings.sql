CREATE TABLE IF NOT EXISTS public.platform_settings (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE,
    platform_name TEXT NOT NULL DEFAULT 'Sociedade Poder Invisível Play',
    platform_short_name TEXT NOT NULL DEFAULT 'Poder Invisível Play',
    sidebar_name TEXT NOT NULL DEFAULT 'Sociedade Poder Invisível Play',
    logo_url TEXT,
    favicon_url TEXT,
    primary_color TEXT NOT NULL DEFAULT '#c9a84c',
    secondary_color TEXT NOT NULL DEFAULT '#1a1a1a',
    accent_color TEXT NOT NULL DEFAULT '#f0d78c',
    background_color TEXT NOT NULL DEFAULT '#0d0d0d',
    surface_color TEXT NOT NULL DEFAULT '#1a1a1a',
    text_color TEXT NOT NULL DEFAULT '#f5f0e0',
    muted_text_color TEXT NOT NULL DEFAULT '#b8b8b8',
    login_title TEXT NOT NULL DEFAULT 'Bem-vindo de volta',
    login_subtitle TEXT NOT NULL DEFAULT 'Acesse sua área exclusiva',
    support_email TEXT,
    website_url TEXT,
    copyright_text TEXT NOT NULL DEFAULT '© 2026 Sociedade Poder Invisível Play. Todos os direitos reservados.',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT singleton_check CHECK (id = TRUE)
);

-- Grant access
GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT ALL ON public.platform_settings TO service_role;
GRANT INSERT, UPDATE ON public.platform_settings TO authenticated;

-- Enable RLS
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public read access for platform settings"
ON public.platform_settings FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Only developers can update platform settings"
ON public.platform_settings FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'developer'))
WITH CHECK (public.has_role(auth.uid(), 'developer'));

CREATE POLICY "Only developers can insert platform settings"
ON public.platform_settings FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'developer'));

-- Insert default row
INSERT INTO public.platform_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;
