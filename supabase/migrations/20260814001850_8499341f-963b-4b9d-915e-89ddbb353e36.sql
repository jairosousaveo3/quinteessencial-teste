
BEGIN;

-- 1. Remover policies de escrita direta para membros
DROP POLICY IF EXISTS "directory insert own" ON public.directory_profiles;
DROP POLICY IF EXISTS "directory update own" ON public.directory_profiles;

-- 2. Garantir que o RLS de SELECT permaneça correto
-- Já existe "directory read", mas vamos reforçar a integridade
DROP POLICY IF EXISTS "directory read" ON public.directory_profiles;
CREATE POLICY "directory read"
ON public.directory_profiles
FOR SELECT
TO authenticated
USING (
  (status = 'approved'::directory_status) OR 
  (user_id = auth.uid()) OR 
  public.has_role(auth.uid(), 'admin')
);

-- 3. Revogar grants de escrita direta para authenticated
-- Membro agora usa server function (service_role)
REVOKE INSERT, UPDATE, DELETE ON public.directory_profiles FROM authenticated;
GRANT SELECT ON public.directory_profiles TO authenticated;

-- 4. Garantir que admin continue com privilégios plenos via policy e grant
-- Note: Admin functions usam supabaseAdmin (service_role), mas é boa prática manter grants para admin se usarem client-side
-- Como a política "directory admin" dá ALL para admins, precisamos garantir grant
GRANT ALL ON public.directory_profiles TO service_role;

COMMIT;