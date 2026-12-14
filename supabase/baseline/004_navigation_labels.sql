-- 004_navigation_labels.sql
-- Navegação e nomenclaturas (white label).
-- Apenas labels exibidos na interface: nenhuma rota, tabela, enum, função
-- ou identificador técnico é alterado.
-- Script idempotente: pode ser executado em instalações novas ou existentes.

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS nav_inicio_label text NOT NULL DEFAULT 'Início',
  ADD COLUMN IF NOT EXISTS nav_modulo_principal_label text NOT NULL DEFAULT 'Área Principal',
  ADD COLUMN IF NOT EXISTS nav_sessao_especial_label text NOT NULL DEFAULT 'Sessão Especial',
  ADD COLUMN IF NOT EXISTS nav_parceiros_label text NOT NULL DEFAULT 'Parceiros',
  ADD COLUMN IF NOT EXISTS nav_consultoria_label text NOT NULL DEFAULT 'Consultoria',
  ADD COLUMN IF NOT EXISTS nav_mentoria_grupo_label text NOT NULL DEFAULT 'Mentoria em Grupo',
  ADD COLUMN IF NOT EXISTS nav_mentoria_individual_label text NOT NULL DEFAULT 'Mentoria Individual',
  ADD COLUMN IF NOT EXISTS nav_eventos_label text NOT NULL DEFAULT 'Eventos',
  ADD COLUMN IF NOT EXISTS nav_afiliados_label text NOT NULL DEFAULT 'Afiliados',
  ADD COLUMN IF NOT EXISTS nav_aulas_materiais_label text NOT NULL DEFAULT 'Aulas e Materiais',
  ADD COLUMN IF NOT EXISTS nav_admin_label text NOT NULL DEFAULT 'Painel Administrativo';
