CREATE TABLE public.directory_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.directory_categories TO authenticated;
GRANT ALL ON public.directory_categories TO service_role;
ALTER TABLE public.directory_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories read" ON public.directory_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "categories admin" ON public.directory_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TYPE public.directory_status AS ENUM ('pending','approved','blocked');

CREATE TABLE public.directory_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  category_id uuid REFERENCES public.directory_categories(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  profession text NOT NULL DEFAULT '',
  company text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  photo_url text,
  pitch text NOT NULL DEFAULT '',
  presentation text NOT NULL DEFAULT '',
  problem_solved text NOT NULL DEFAULT '',
  audience text NOT NULL DEFAULT '',
  services text[] NOT NULL DEFAULT '{}',
  products text[] NOT NULL DEFAULT '{}',
  differentials text NOT NULL DEFAULT '',
  service_format text NOT NULL DEFAULT 'online',
  whatsapp text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  status public.directory_status NOT NULL DEFAULT 'pending',
  featured boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.directory_profiles TO authenticated;
GRANT ALL ON public.directory_profiles TO service_role;
ALTER TABLE public.directory_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "directory read" ON public.directory_profiles FOR SELECT TO authenticated
  USING (public.is_active(auth.uid()) AND (status = 'approved' OR user_id = auth.uid() OR public.has_role(auth.uid(),'admin')));
CREATE POLICY "directory insert own" ON public.directory_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "directory update own" ON public.directory_profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "directory admin" ON public.directory_profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_directory_profiles_updated BEFORE UPDATE ON public.directory_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_directory_categories_updated BEFORE UPDATE ON public.directory_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_directory_profiles_status ON public.directory_profiles(status);
CREATE INDEX idx_directory_profiles_category ON public.directory_profiles(category_id);

INSERT INTO public.directory_categories (name, slug, position) VALUES
  ('Marketing e Publicidade','marketing-e-publicidade',0),
  ('Design','design',1),
  ('Tecnologia','tecnologia',2),
  ('Saúde','saude',3),
  ('Educação','educacao',4),
  ('Consultoria','consultoria',5),
  ('Jurídico','juridico',6),
  ('Contabilidade','contabilidade',7),
  ('Fotografia e Vídeo','fotografia-e-video',8),
  ('Construção e Arquitetura','construcao-e-arquitetura',9),
  ('Comércio e Produtos','comercio-e-produtos',10),
  ('Outros','outros',11);