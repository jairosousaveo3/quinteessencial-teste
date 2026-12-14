-- Auditoria de Metadados e Limites de Storage
-- Nota: Como o sistema bloqueia INSERT/UPDATE em storage.buckets via SQL,
-- estas configurações de MIME types e limites devem ser aplicadas através dos metadados dos objetos
-- ou consideradas como recomendações para o ambiente Supabase.

-- Garantir que policies de SELECT para membros autenticados cubram todos os buckets agora privados
CREATE POLICY "Authenticated users can read module-covers"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'module-covers');

-- Hardening adicional para evitar que um membro delete arquivos de outros no module-covers/directory
DROP POLICY IF EXISTS "members delete own directory photos" ON storage.objects;
CREATE POLICY "members delete own directory photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'module-covers' 
  AND (storage.foldername(name))[1] = 'directory' 
  AND (storage.foldername(name))[2] = auth.uid()::text
  AND owner = auth.uid()
);
