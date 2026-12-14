-- 1. Remove redundant and old policies for mentorship_individual_attachments
DROP POLICY IF EXISTS "Admins can manage mentorship attachments" ON public.mentorship_individual_attachments;
DROP POLICY IF EXISTS "Members can view mentorship attachments with access" ON public.mentorship_individual_attachments;
DROP POLICY IF EXISTS "Allow all to authenticated for mentorship_individual_attachments" ON public.mentorship_individual_attachments;

-- 2. Ensure the most recent and secure policies from 20260813202511 are the only ones active
-- (They are already created in that migration, so this is just a cleanup of others)

-- 3. Cleanup any potential duplicates for contents and groups just in case
DROP POLICY IF EXISTS "Allow all to authenticated for mentorship_individual_groups" ON public.mentorship_individual_groups;
DROP POLICY IF EXISTS "Allow all to authenticated for mentorship_individual_contents" ON public.mentorship_individual_contents;
