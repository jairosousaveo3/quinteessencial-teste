-- 1. Revoke public access from anon role
REVOKE SELECT ON public.extra_sessions FROM anon;
REVOKE SELECT ON public.extra_session_contents FROM anon;
REVOKE SELECT ON public.extra_session_attachments FROM anon;

-- 2. Remove insecure policies
DROP POLICY IF EXISTS "Public read extra_sessions" ON public.extra_sessions;
DROP POLICY IF EXISTS "Public read extra_session_contents" ON public.extra_session_contents;
DROP POLICY IF EXISTS "Public read extra_session_attachments" ON public.extra_session_attachments;

-- 3. Implement secure Member policies for extra_sessions
CREATE POLICY "Members can read granted published extra sessions"
ON public.extra_sessions
FOR SELECT
TO authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.extra_session_access esa
    WHERE esa.member_id = auth.uid()
      AND esa.session_id = extra_sessions.id
      AND esa.granted = true
  )
);

-- 4. Implement secure Member policies for extra_session_contents
CREATE POLICY "Members can read contents of granted extra sessions"
ON public.extra_session_contents
FOR SELECT
TO authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.extra_sessions es
    JOIN public.extra_session_access esa
      ON esa.session_id = es.id
    WHERE es.id = extra_session_contents.session_id
      AND es.status = 'published'
      AND esa.member_id = auth.uid()
      AND esa.granted = true
  )
);

-- 5. Implement secure Member policies for extra_session_attachments
CREATE POLICY "Members can read attachments of granted extra sessions"
ON public.extra_session_attachments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.extra_session_contents esc
    JOIN public.extra_sessions es
      ON es.id = esc.session_id
    JOIN public.extra_session_access esa
      ON esa.session_id = es.id
    WHERE esc.id = extra_session_attachments.content_id
      AND esc.status = 'published'
      AND es.status = 'published'
      AND esa.member_id = auth.uid()
      AND esa.granted = true
  )
);

-- 6. Ensure extra_session_progress remains secure (already limited to auth.uid() = user_id)
-- Just reaffirming the policy check as requested.
