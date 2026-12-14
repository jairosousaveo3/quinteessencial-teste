-- Create configuration table for Ambassador module
CREATE TABLE public.ambassador_module_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT 'Embaixadores do Poder',
  subtitle TEXT NOT NULL DEFAULT 'Faça parte da nossa rede.',
  description TEXT,
  cover_image_url TEXT,
  button_label TEXT DEFAULT 'Quero ser Embaixador',
  external_url TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Initial default settings
INSERT INTO public.ambassador_module_settings (title, subtitle, description, button_label, status)
VALUES ('Embaixadores do Poder', 'Faça parte da nossa rede.', 'Transforme sua influência e suas conexões em oportunidades.', 'Quero ser Embaixador', 'active');

GRANT SELECT ON public.ambassador_module_settings TO authenticated;
GRANT ALL ON public.ambassador_module_settings TO service_role;
ALTER TABLE public.ambassador_module_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage settings" ON public.ambassador_module_settings
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can view settings" ON public.ambassador_module_settings
FOR SELECT TO authenticated
USING (true);
