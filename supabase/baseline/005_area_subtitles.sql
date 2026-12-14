-- 005_area_subtitles.sql
-- Textos estruturais das áreas (white label).
-- Apenas subtítulos exibidos na interface: nenhuma rota, tabela, enum, função
-- ou identificador técnico é alterado.
-- Script idempotente: pode ser executado em instalações novas ou existentes.

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS nav_modulo_principal_subtitle text NOT NULL DEFAULT 'Conteúdos e materiais principais da plataforma.',
  ADD COLUMN IF NOT EXISTS nav_sessao_especial_subtitle text NOT NULL DEFAULT 'Conteúdos e encontros especiais para membros.',
  ADD COLUMN IF NOT EXISTS nav_parceiros_subtitle text NOT NULL DEFAULT 'Conheça profissionais e parceiros da comunidade.',
  ADD COLUMN IF NOT EXISTS nav_consultoria_subtitle text NOT NULL DEFAULT 'Acesse conteúdos, materiais e orientações de consultoria.',
  ADD COLUMN IF NOT EXISTS nav_mentoria_grupo_subtitle text NOT NULL DEFAULT 'Conteúdos e encontros destinados à experiência em grupo.',
  ADD COLUMN IF NOT EXISTS nav_mentoria_individual_subtitle text NOT NULL DEFAULT 'Conteúdos e materiais do acompanhamento individual.',
  ADD COLUMN IF NOT EXISTS nav_eventos_subtitle text NOT NULL DEFAULT 'Confira os próximos encontros e eventos.',
  ADD COLUMN IF NOT EXISTS nav_afiliados_subtitle text NOT NULL DEFAULT 'Informações e recursos do programa de indicação.',
  ADD COLUMN IF NOT EXISTS nav_aulas_materiais_subtitle text NOT NULL DEFAULT 'Acesse aulas, arquivos e materiais complementares.';
