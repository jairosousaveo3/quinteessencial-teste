-- Run the migration content to apply changes immediately
-- 1. CLEANUP: Remove old permissive policies
DROP POLICY IF EXISTS "Allow all to authenticated for mentorship_individual_groups" ON public.mentorship_individual_groups;
DROP POLICY IF EXISTS "Allow all to authenticated for mentorship_individual_contents" ON public.mentorship_individual_contents;
DROP POLICY IF EXISTS "Allow all to authenticated for mentorship_individual_attachments" ON public.mentorship_individual_attachments;
DROP POLICY IF EXISTS "Users can manage their own progress in mentorship_individual" ON public.mentorship_individual_progress;

-- 2. POLICIES FOR mentorship_individual_groups
CREATE POLICY "Admins can manage mentorship_individual_groups"
ON public.mentorship_individual_groups
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can read granted mentorship_individual_groups"
ON public.mentorship_individual_groups
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mentorship_individual_access acc
    WHERE acc.member_id = auth.uid()
      AND acc.group_id = public.mentorship_individual_groups.id
      AND acc.granted = true
  )
);

-- 3. POLICIES FOR mentorship_individual_contents
CREATE POLICY "Admins can manage mentorship_individual_contents"
ON public.mentorship_individual_contents
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can read mentorship_individual_contents of granted groups"
ON public.mentorship_individual_contents
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mentorship_individual_access acc
    WHERE acc.member_id = auth.uid()
      AND acc.group_id = public.mentorship_individual_contents.group_id
      AND acc.granted = true
  )
);

-- 4. POLICIES FOR mentorship_individual_attachments
CREATE POLICY "Admins can manage mentorship_individual_attachments"
ON public.mentorship_individual_attachments
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can read mentorship_individual_attachments of granted groups"
ON public.mentorship_individual_attachments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mentorship_individual_contents cont
    JOIN public.mentorship_individual_access acc ON acc.group_id = cont.group_id
    WHERE cont.id = public.mentorship_individual_attachments.content_id
      AND acc.member_id = auth.uid()
      AND acc.granted = true
  )
);

-- 5. POLICIES FOR mentorship_individual_progress
DROP POLICY IF EXISTS "Admins can view all mentorship_individual_progress" ON public.mentorship_individual_progress;
DROP POLICY IF EXISTS "Users can manage their own mentorship_individual_progress" ON public.mentorship_individual_progress;

CREATE POLICY "Admins can view all mentorship_individual_progress"
ON public.mentorship_individual_progress
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can manage their own mentorship_individual_progress"
ON public.mentorship_individual_progress
FOR ALL
TO authenticated
USING (auth.uid() = member_id)
WITH CHECK (auth.uid() = member_id);
