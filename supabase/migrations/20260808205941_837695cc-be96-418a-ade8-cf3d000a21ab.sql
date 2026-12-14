-- Garantir permissões de esquema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Resetar e recriar políticas para mentorship_requests
ALTER TABLE public.mentorship_requests DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can insert their own requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Users can view their own requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can manage all requests" ON public.mentorship_requests;

ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

-- Política de inserção: permitir que qualquer usuário autenticado insira, 
-- desde que o user_id corresponda ao seu próprio ID de autenticação.
CREATE POLICY "Users can insert their own requests"
ON public.mentorship_requests
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Política de visualização: o usuário vê os seus e admins vêem todos
CREATE POLICY "Users can view their own requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Política para Admins (Update/Delete)
CREATE POLICY "Admins can manage all requests"
ON public.mentorship_requests
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Garantir GRANTs explícitos (crucial para o erro de permissão)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentorship_requests TO authenticated;
GRANT ALL ON public.mentorship_requests TO service_role;

-- Repetir para individual_mentorship_recordings por segurança
ALTER TABLE public.individual_mentorship_recordings DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own recordings" ON public.individual_mentorship_recordings;
ALTER TABLE public.individual_mentorship_recordings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own recordings"
ON public.individual_mentorship_recordings
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

GRANT SELECT ON public.individual_mentorship_recordings TO authenticated;
GRANT ALL ON public.individual_mentorship_recordings TO service_role;
