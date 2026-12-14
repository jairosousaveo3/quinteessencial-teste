-- Migration to fix the typo "Sessão Extaordinária" to "Sessão Extraordinária"
UPDATE public.modules SET title = REPLACE(title, 'Sessão Extaordinária', 'Sessão Extraordinária') WHERE title ILIKE '%Sessão Extaordinária%';
UPDATE public.contents SET title = REPLACE(title, 'Sessão Extaordinária', 'Sessão Extraordinária') WHERE title ILIKE '%Sessão Extaordinária%';
UPDATE public.content_attachments SET title = REPLACE(title, 'Sessão Extaordinária', 'Sessão Extraordinária') WHERE title ILIKE '%Sessão Extaordinária%';
