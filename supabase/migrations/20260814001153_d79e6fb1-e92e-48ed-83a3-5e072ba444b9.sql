-- 20260814001100_hardening_consultancy_mentorship_v2.sql

-- PART 1: CONSULTANCY HARDENING
-- Remove permissive policies
DROP POLICY IF EXISTS "Allow members to view published contents" ON public.consultancy_contents;
DROP POLICY IF EXISTS "Allow members to view attachments" ON public.consultancy_attachments;

-- 1. CONSULTANCY CONTENTS POLICY
-- Members can only see published content if they have access and the group is published
CREATE POLICY "Members can read granted consultancy contents"
ON public.consultancy_contents
FOR SELECT
TO authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.consultancy_groups cg
    JOIN public.consultancy_access ca ON ca.group_id = cg.id
    WHERE cg.id = consultancy_contents.group_id
      AND cg.status = 'published'
      AND ca.member_id = auth.uid()
      AND ca.granted = true
  )
);

-- 2. CONSULTANCY ATTACHMENTS POLICY
-- Inherit access from content -> group -> access
CREATE POLICY "Members can view granted consultancy attachments"
ON public.consultancy_attachments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.consultancy_contents cc
    JOIN public.consultancy_groups cg ON cg.id = cc.group_id
    JOIN public.consultancy_access ca ON ca.group_id = cg.id
    WHERE cc.id = consultancy_attachments.content_id
      AND cc.status = 'published'
      AND cg.status = 'published'
      AND ca.member_id = auth.uid()
      AND ca.granted = true
  )
);

-- 3. ADMIN POLICIES FOR CONSULTANCY (Ensuring CRUD)
DROP POLICY IF EXISTS "Admins can manage consultancy_contents" ON public.consultancy_contents;
CREATE POLICY "Admins can manage consultancy_contents"
ON public.consultancy_contents
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage consultancy_attachments" ON public.consultancy_attachments;
CREATE POLICY "Admins can manage consultancy_attachments"
ON public.consultancy_attachments
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- PART 2: MENTORIA EM GRUPO HARDENING
-- Remove permissive policies
DROP POLICY IF EXISTS "Public contents are viewable by authenticated" ON public.mentorship_contents;
DROP POLICY IF EXISTS "Attachments are viewable by authenticated" ON public.mentorship_attachments;

-- 1. MENTORSHIP CONTENTS POLICY
CREATE POLICY "Members can read granted mentorship contents"
ON public.mentorship_contents
FOR SELECT
TO authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.mentorship_groups mg
    JOIN public.mentorship_access ma ON ma.group_id = mg.id
    WHERE mg.id = mentorship_contents.group_id
      AND mg.status = 'published'
      AND ma.member_id = auth.uid()
      AND ma.granted = true
  )
);

-- 2. MENTORSHIP ATTACHMENTS POLICY
CREATE POLICY "Members can view granted mentorship attachments"
ON public.mentorship_attachments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.mentorship_contents mc
    JOIN public.mentorship_groups mg ON mg.id = mc.group_id
    JOIN public.mentorship_access ma ON ma.group_id = mg.id
    WHERE mc.id = mentorship_attachments.content_id
      AND mc.status = 'published'
      AND mg.status = 'published'
      AND ma.member_id = auth.uid()
      AND ma.granted = true
  )
);

-- 3. ADMIN POLICIES FOR MENTORSHIP (Verify/Create)
DROP POLICY IF EXISTS "Admins can manage mentorship_contents" ON public.mentorship_contents;
CREATE POLICY "Admins can manage mentorship_contents"
ON public.mentorship_contents
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage mentorship_attachments" ON public.mentorship_attachments;
CREATE POLICY "Admins can manage mentorship_attachments"
ON public.mentorship_attachments
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- PART 3: PROGRESS PROTECTION
-- Consultancy Progress (Uses user_id)
DROP POLICY IF EXISTS "Users can view their own consultancy progress" ON public.consultancy_progress;
DROP POLICY IF EXISTS "Users can insert their own consultancy progress" ON public.consultancy_progress;
DROP POLICY IF EXISTS "Users can update their own consultancy progress" ON public.consultancy_progress;

CREATE POLICY "Users can manage own consultancy progress"
ON public.consultancy_progress
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Mentorship Progress (Uses member_id)
DROP POLICY IF EXISTS "Users can view their own progress" ON public.mentorship_progress;
DROP POLICY IF EXISTS "Users can insert their own progress" ON public.mentorship_progress;
DROP POLICY IF EXISTS "Users can update their own progress" ON public.mentorship_progress;

CREATE POLICY "Users can manage own mentorship progress"
ON public.mentorship_progress
FOR ALL
TO authenticated
USING (auth.uid() = member_id)
WITH CHECK (auth.uid() = member_id);

-- PART 4: ACCESS CONTROL (Consultancy Access for Members)
-- Ensure consultancy_access is SELECT only for owner
DROP POLICY IF EXISTS "Members can see their own consultancy_access" ON public.consultancy_access;
CREATE POLICY "Members can see their own consultancy_access"
ON public.consultancy_access
FOR SELECT
TO authenticated
USING (auth.uid() = member_id);

-- Ensure mentorship_access is SELECT only for owner
DROP POLICY IF EXISTS "Users can view their own access" ON public.mentorship_access;
CREATE POLICY "Members can see their own mentorship_access"
ON public.mentorship_access
FOR SELECT
TO authenticated
USING (auth.uid() = member_id);
