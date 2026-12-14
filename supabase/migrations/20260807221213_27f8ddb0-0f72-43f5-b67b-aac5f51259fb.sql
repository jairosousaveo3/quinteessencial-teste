CREATE TABLE public.extra_session_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content_id uuid NOT NULL REFERENCES public.extra_session_contents(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.extra_sessions(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress',
  position_seconds integer NOT NULL DEFAULT 0,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT extra_session_progress_user_content_key UNIQUE (user_id, content_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.extra_session_progress TO authenticated;
GRANT ALL ON public.extra_session_progress TO service_role;

ALTER TABLE public.extra_session_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read own extra session progress"
ON public.extra_session_progress FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Members create own extra session progress"
ON public.extra_session_progress FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members update own extra session progress"
ON public.extra_session_progress FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members delete own extra session progress"
ON public.extra_session_progress FOR DELETE TO authenticated
USING (auth.uid() = user_id);

CREATE TRIGGER extra_session_progress_set_updated_at
BEFORE UPDATE ON public.extra_session_progress
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();