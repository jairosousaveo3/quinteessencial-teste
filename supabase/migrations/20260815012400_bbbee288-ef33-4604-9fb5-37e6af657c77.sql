INSERT INTO public.user_roles (user_id, role)
VALUES ('dda2b982-16d9-44f8-a7cb-71d571d58743', 'developer')
ON CONFLICT (user_id, role) DO NOTHING;