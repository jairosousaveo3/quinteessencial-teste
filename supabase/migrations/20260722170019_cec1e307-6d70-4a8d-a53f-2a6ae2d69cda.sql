
-- Auto-grant access to all published modules for new members, and trigger on module publish
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'member')
  ON CONFLICT DO NOTHING;
  INSERT INTO public.member_module_access (member_id, module_id, granted)
  SELECT NEW.id, m.id, true FROM public.modules m WHERE m.status = 'published'
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

-- When a module becomes published, grant access to all existing members
CREATE OR REPLACE FUNCTION public.grant_module_to_all_members()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO public.member_module_access (member_id, module_id, granted)
    SELECT p.id, NEW.id, true FROM public.profiles p
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_module_published ON public.modules;
CREATE TRIGGER on_module_published
AFTER INSERT OR UPDATE OF status ON public.modules
FOR EACH ROW EXECUTE FUNCTION public.grant_module_to_all_members();

-- Backfill: grant access to every existing member for every published module
INSERT INTO public.member_module_access (member_id, module_id, granted)
SELECT p.id, m.id, true
FROM public.profiles p
CROSS JOIN public.modules m
WHERE m.status = 'published'
ON CONFLICT DO NOTHING;
