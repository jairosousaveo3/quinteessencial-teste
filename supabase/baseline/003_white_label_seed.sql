-- 003_white_label_seed.sql
-- White Label Base 1.0 — seed mínimo e neutro.
-- Cria APENAS os registros técnicos que a aplicação precisa para abrir.
-- Não cria usuários, membros, conteúdos, módulos, eventos, parceiros nem progresso.
-- Execute DEPOIS do 001 e do 002.

-- 1) platform_settings: tabela singleton (id boolean = true) lida em toda renderização
--    (nome da plataforma, cores, textos de login, rodapé). Sem esta linha a aplicação
--    não consegue montar o branding e a Home falha.
INSERT INTO public.platform_settings (
  id,
  platform_name,
  platform_short_name,
  sidebar_name,
  login_title,
  login_subtitle,
  copyright_text,
  nav_inicio_label,
  nav_modulo_principal_label,
  nav_sessao_especial_label,
  nav_parceiros_label,
  nav_consultoria_label,
  nav_mentoria_grupo_label,
  nav_mentoria_individual_label,
  nav_eventos_label,
  nav_afiliados_label,
  nav_aulas_materiais_label,
  nav_admin_label,
  nav_modulo_principal_subtitle,
  nav_sessao_especial_subtitle,
  nav_parceiros_subtitle,
  nav_consultoria_subtitle,
  nav_mentoria_grupo_subtitle,
  nav_mentoria_individual_subtitle,
  nav_eventos_subtitle,
  nav_afiliados_subtitle,
  nav_aulas_materiais_subtitle
) VALUES (
  true,
  'Sua Plataforma',
  'Plataforma',
  'Sua Plataforma',
  'Bem-vindo',
  'Acesse sua área de membros',
  'Todos os direitos reservados',
  'Início',
  'Área Principal',
  'Sessão Especial',
  'Parceiros',
  'Consultoria',
  'Mentoria em Grupo',
  'Mentoria Individual',
  'Eventos',
  'Afiliados',
  'Aulas e Materiais',
  'Painel Administrativo',
  'Conteúdos e materiais principais da plataforma.',
  'Conteúdos e encontros especiais para membros.',
  'Conheça profissionais e parceiros da comunidade.',
  'Acesse conteúdos, materiais e orientações de consultoria.',
  'Conteúdos e encontros destinados à experiência em grupo.',
  'Conteúdos e materiais do acompanhamento individual.',
  'Confira os próximos encontros e eventos.',
  'Informações e recursos do programa de indicação.',
  'Acesse aulas, arquivos e materiais complementares.'
)
ON CONFLICT (id) DO NOTHING;

-- 2) admin_bootstrap_state: tabela singleton de controle do provisionamento do
--    primeiro administrador. Precisa existir no estado 'idle' para que o fluxo
--    /setup-admin consiga reivindicar o bootstrap.
INSERT INTO public.admin_bootstrap_state (id, status)
VALUES (true, 'idle')
ON CONFLICT (id) DO NOTHING;

-- 3) ambassador_module_settings: registro único de configuração do módulo de
--    parceiros/indicações. A tela administrativa espera exatamente uma linha.
--    Fica inativo por padrão, com textos neutros.
INSERT INTO public.ambassador_module_settings (title, subtitle, button_label, status)
SELECT 'Rede de Parceiros', 'Faça parte da nossa rede.', 'Quero participar', 'inactive'
WHERE NOT EXISTS (SELECT 1 FROM public.ambassador_module_settings);


-- 4) modules: 4 módulos demonstrativos neutros para que uma instalação nova
--    não apareça vazia. Podem ser renomeados, editados ou excluídos pelo admin
--    sem nenhuma trava. Idempotente por título.
--    As capas apontam para arquivos neutros servidos pela própria aplicação
--    (/public/defaults). Para usar o Storage, faça upload em
--    module-covers/defaults/<arquivo>.webp e troque o valor por
--    'storage://module-covers/defaults/module-01.webp' (etc).
INSERT INTO public.modules (title, description, cover_image_url, position, status)
SELECT v.title, v.description, v.cover, v.position, 'published'::module_status
FROM (VALUES
  ('Módulo 01', 'Conteúdos e materiais organizados para sua jornada.', '/defaults/module-01.webp', 1),
  ('Módulo 02', 'Aulas, orientações e recursos da plataforma.', '/defaults/module-02.webp', 2),
  ('Módulo 03', 'Materiais complementares e conteúdos exclusivos.', '/defaults/module-03.webp', 3),
  ('Conteúdo Especial', 'Conteúdos em destaque para os membros da plataforma.', '/defaults/special-content.webp', 4)
) AS v(title, description, cover, position)
WHERE NOT EXISTS (SELECT 1 FROM public.modules m WHERE m.title = v.title);

-- Nada além disso é inserido: sem usuários, progresso, aulas, eventos,
-- parceiros, mentorias ou banners.
