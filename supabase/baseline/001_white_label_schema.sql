-- 001_white_label_schema.sql
-- White Label Base 1.0 — estrutura FINAL da aplicação (schema public + objetos de app).
-- Contém: enums, tabelas, constraints, indexes, functions/RPC, triggers, grants, RLS e policies.
-- NÃO contém dados de nenhum cliente (sem usuários, conteúdos, progresso, eventos ou parceiros).
-- Execute este arquivo PRIMEIRO em um projeto Supabase novo e vazio.

-- ============ ENUM TYPES ============
CREATE TYPE public.app_role AS ENUM ('admin', 'member', 'developer');
CREATE TYPE public.content_status AS ENUM ('published', 'hidden');
CREATE TYPE public.content_type AS ENUM ('lesson', 'support_video', 'pdf', 'presentation', 'document', 'image', 'complementary_material');
CREATE TYPE public.directory_status AS ENUM ('pending', 'approved', 'blocked');
CREATE TYPE public.module_status AS ENUM ('published', 'hidden');
CREATE TYPE public.user_status AS ENUM ('active', 'blocked');

-- ============ TABLES ============
CREATE TABLE public.admin_bootstrap_state (
  id boolean DEFAULT true NOT NULL,
  status text DEFAULT 'idle'::text NOT NULL,
  attempt_id uuid,
  locked_at timestamp with time zone,
  completed_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.ambassador_module_settings (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text DEFAULT 'Rede de Parceiros'::text NOT NULL,
  subtitle text DEFAULT 'Faça parte da nossa rede.'::text NOT NULL,
  description text,
  cover_image_url text,
  button_label text DEFAULT 'Quero ser Embaixador'::text,
  external_url text,
  status text DEFAULT 'active'::text,
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.banners (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text DEFAULT ''::text NOT NULL,
  image_url text NOT NULL,
  link_url text,
  active boolean DEFAULT true NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  placement text DEFAULT 'home'::text NOT NULL
);

CREATE TABLE public.consultancy_access (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id uuid NOT NULL,
  group_id uuid NOT NULL,
  granted boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.consultancy_attachments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  content_id uuid,
  title text NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text,
  preview_url text,
  download_url text,
  kind text DEFAULT 'pdf'::text,
  position integer DEFAULT 0,
  allow_download boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.consultancy_contents (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  group_id uuid,
  title text NOT NULL,
  description text,
  drive_url text,
  drive_file_id text,
  preview_url text,
  download_url text,
  content_type text DEFAULT 'video'::text,
  duration_text text,
  movie_url text,
  movie_title text,
  movie_note text,
  position integer DEFAULT 0,
  status text DEFAULT 'published'::text,
  allow_download boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.consultancy_groups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text,
  cover_image_url text,
  position integer DEFAULT 0,
  status text DEFAULT 'published'::text,
  created_at timestamp with time zone DEFAULT now(),
  price text,
  duration text,
  instructor text
);

CREATE TABLE public.consultancy_progress (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  content_id uuid,
  group_id uuid,
  status text DEFAULT 'not_started'::text,
  position_seconds integer DEFAULT 0,
  completed_at timestamp with time zone,
  last_seen_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.content_attachments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  content_id uuid NOT NULL,
  title text NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text NOT NULL,
  preview_url text NOT NULL,
  download_url text NOT NULL,
  kind text DEFAULT 'document'::text NOT NULL,
  allow_download boolean DEFAULT true NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.content_progress (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  content_id uuid NOT NULL,
  module_id uuid NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  position_seconds integer DEFAULT 0 NOT NULL,
  last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.contents (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  module_id uuid NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text NOT NULL,
  content_type content_type DEFAULT 'lesson'::content_type NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text NOT NULL,
  preview_url text NOT NULL,
  download_url text NOT NULL,
  thumbnail_url text,
  allow_download boolean DEFAULT true NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  status content_status DEFAULT 'published'::content_status NOT NULL,
  duration_text text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  movie_url text,
  movie_title text,
  movie_note text
);

CREATE TABLE public.directory_categories (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.directory_profiles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  category_id uuid,
  full_name text NOT NULL,
  profession text DEFAULT ''::text NOT NULL,
  company text DEFAULT ''::text NOT NULL,
  city text DEFAULT ''::text NOT NULL,
  state text DEFAULT ''::text NOT NULL,
  photo_url text,
  pitch text DEFAULT ''::text NOT NULL,
  presentation text DEFAULT ''::text NOT NULL,
  problem_solved text DEFAULT ''::text NOT NULL,
  audience text DEFAULT ''::text NOT NULL,
  services text[] DEFAULT '{}'::text[] NOT NULL,
  products text[] DEFAULT '{}'::text[] NOT NULL,
  differentials text DEFAULT ''::text NOT NULL,
  service_format text DEFAULT 'online'::text NOT NULL,
  whatsapp text DEFAULT ''::text NOT NULL,
  instagram text DEFAULT ''::text NOT NULL,
  website text DEFAULT ''::text NOT NULL,
  status directory_status DEFAULT 'pending'::directory_status NOT NULL,
  featured boolean DEFAULT false NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  linkedin text DEFAULT ''::text NOT NULL,
  tiktok text DEFAULT ''::text NOT NULL,
  facebook text DEFAULT ''::text NOT NULL,
  video_url text DEFAULT ''::text NOT NULL
);

CREATE TABLE public.event_registrations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  status text DEFAULT 'registered'::text NOT NULL,
  registration_date timestamp with time zone DEFAULT now(),
  cancellation_date timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.extra_session_access (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id uuid NOT NULL,
  session_id uuid NOT NULL,
  granted boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.extra_session_attachments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  content_id uuid NOT NULL,
  title text NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text NOT NULL,
  preview_url text NOT NULL,
  download_url text NOT NULL,
  kind text DEFAULT 'document'::text NOT NULL,
  allow_download boolean DEFAULT true,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.extra_session_contents (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  session_id uuid NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text,
  drive_url text NOT NULL,
  drive_file_id text NOT NULL,
  preview_url text NOT NULL,
  download_url text NOT NULL,
  content_type text NOT NULL,
  duration_text text,
  movie_url text,
  movie_title text,
  movie_note text,
  allow_download boolean DEFAULT true,
  status text DEFAULT 'published'::text NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  thumbnail_url text
);

CREATE TABLE public.extra_session_progress (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  content_id uuid NOT NULL,
  session_id uuid NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  position_seconds integer DEFAULT 0 NOT NULL,
  last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.extra_sessions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text,
  cover_image_url text,
  status text DEFAULT 'published'::text NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.member_module_access (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id uuid NOT NULL,
  module_id uuid NOT NULL,
  granted boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.mentorship_access (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id uuid NOT NULL,
  group_id uuid NOT NULL,
  granted boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.mentorship_attachments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  content_id uuid NOT NULL,
  title text NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text,
  preview_url text,
  download_url text,
  kind text NOT NULL,
  allow_download boolean DEFAULT true NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.mentorship_contents (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  group_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  drive_url text NOT NULL,
  drive_file_id text,
  preview_url text,
  download_url text,
  content_type text NOT NULL,
  duration_text text,
  movie_url text,
  movie_title text,
  movie_note text,
  allow_download boolean DEFAULT true NOT NULL,
  status text DEFAULT 'published'::text NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.mentorship_groups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text,
  cover_image_url text,
  status text DEFAULT 'published'::text NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  price text,
  duration text
);

CREATE TABLE public.mentorship_individual_access (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id uuid NOT NULL,
  group_id uuid NOT NULL,
  granted boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.mentorship_individual_attachments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  content_id uuid,
  title text NOT NULL,
  drive_url text NOT NULL,
  drive_file_id text,
  preview_url text,
  download_url text,
  kind text DEFAULT 'document'::text,
  allow_download boolean DEFAULT true,
  position integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.mentorship_individual_contents (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  group_id uuid,
  title text NOT NULL,
  description text,
  drive_url text NOT NULL,
  drive_file_id text,
  preview_url text,
  download_url text,
  content_type text NOT NULL,
  duration_text text,
  allow_download boolean DEFAULT true,
  status text DEFAULT 'published'::text,
  position integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  movie_url text,
  movie_title text,
  movie_note text
);

CREATE TABLE public.mentorship_individual_groups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text,
  cover_image_url text,
  status text DEFAULT 'published'::text,
  position integer DEFAULT 0,
  price text,
  duration text,
  instructor text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.mentorship_individual_progress (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id uuid,
  content_id uuid,
  status text DEFAULT 'completed'::text,
  last_watched_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.mentorship_progress (
  member_id uuid NOT NULL,
  content_id uuid NOT NULL,
  group_id uuid NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  position_seconds integer DEFAULT 0 NOT NULL,
  last_watched_at timestamp with time zone DEFAULT now() NOT NULL,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.modules (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text NOT NULL,
  cover_image_url text,
  position integer DEFAULT 0 NOT NULL,
  status module_status DEFAULT 'published'::module_status NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.platform_settings (
  id boolean DEFAULT true NOT NULL,
  platform_name text DEFAULT 'Sua Plataforma'::text NOT NULL,
  platform_short_name text DEFAULT 'Plataforma'::text NOT NULL,
  sidebar_name text DEFAULT 'Sua Plataforma'::text NOT NULL,
  logo_url text,
  favicon_url text,
  primary_color text DEFAULT '#c9a84c'::text NOT NULL,
  secondary_color text DEFAULT '#1a1a1a'::text NOT NULL,
  accent_color text DEFAULT '#f0d78c'::text NOT NULL,
  background_color text DEFAULT '#0d0d0d'::text NOT NULL,
  surface_color text DEFAULT '#1a1a1a'::text NOT NULL,
  text_color text DEFAULT '#f5f0e0'::text NOT NULL,
  muted_text_color text DEFAULT '#b8b8b8'::text NOT NULL,
  login_title text DEFAULT 'Bem-vindo'::text NOT NULL,
  login_subtitle text DEFAULT 'Acesse sua área de membros'::text NOT NULL,
  support_email text,
  website_url text,
  copyright_text text DEFAULT 'Todos os direitos reservados'::text NOT NULL,
  nav_inicio_label text DEFAULT 'Início'::text NOT NULL,
  nav_modulo_principal_label text DEFAULT 'Área Principal'::text NOT NULL,
  nav_sessao_especial_label text DEFAULT 'Sessão Especial'::text NOT NULL,
  nav_parceiros_label text DEFAULT 'Parceiros'::text NOT NULL,
  nav_consultoria_label text DEFAULT 'Consultoria'::text NOT NULL,
  nav_mentoria_grupo_label text DEFAULT 'Mentoria em Grupo'::text NOT NULL,
  nav_mentoria_individual_label text DEFAULT 'Mentoria Individual'::text NOT NULL,
  nav_eventos_label text DEFAULT 'Eventos'::text NOT NULL,
  nav_afiliados_label text DEFAULT 'Afiliados'::text NOT NULL,
  nav_aulas_materiais_label text DEFAULT 'Aulas e Materiais'::text NOT NULL,
  nav_admin_label text DEFAULT 'Painel Administrativo'::text NOT NULL,
  nav_modulo_principal_subtitle text DEFAULT 'Conteúdos e materiais principais da plataforma.'::text NOT NULL,
  nav_sessao_especial_subtitle text DEFAULT 'Conteúdos e encontros especiais para membros.'::text NOT NULL,
  nav_parceiros_subtitle text DEFAULT 'Conheça profissionais e parceiros da comunidade.'::text NOT NULL,
  nav_consultoria_subtitle text DEFAULT 'Acesse conteúdos, materiais e orientações de consultoria.'::text NOT NULL,
  nav_mentoria_grupo_subtitle text DEFAULT 'Conteúdos e encontros destinados à experiência em grupo.'::text NOT NULL,
  nav_mentoria_individual_subtitle text DEFAULT 'Conteúdos e materiais do acompanhamento individual.'::text NOT NULL,
  nav_eventos_subtitle text DEFAULT 'Confira os próximos encontros e eventos.'::text NOT NULL,
  nav_afiliados_subtitle text DEFAULT 'Informações e recursos do programa de indicação.'::text NOT NULL,
  nav_aulas_materiais_subtitle text DEFAULT 'Acesse aulas, arquivos e materiais complementares.'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.power_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  short_description text,
  full_description text,
  image_url text,
  event_date timestamp with time zone NOT NULL,
  event_time text,
  location text,
  event_type text DEFAULT 'presencial'::text NOT NULL,
  event_link text,
  registration_start timestamp with time zone,
  registration_end timestamp with time zone,
  participant_limit integer,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  deleted_at timestamp with time zone
);

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  full_name text DEFAULT ''::text NOT NULL,
  email text NOT NULL,
  status user_status DEFAULT 'active'::user_status NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.user_roles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  role app_role NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- ============ CONSTRAINTS (PK / UNIQUE / CHECK / FK) ============
ALTER TABLE public.admin_bootstrap_state ADD CONSTRAINT admin_bootstrap_state_pkey PRIMARY KEY (id);
ALTER TABLE public.ambassador_module_settings ADD CONSTRAINT ambassador_module_settings_pkey PRIMARY KEY (id);
ALTER TABLE public.banners ADD CONSTRAINT banners_pkey PRIMARY KEY (id);
ALTER TABLE public.consultancy_access ADD CONSTRAINT consultancy_access_pkey PRIMARY KEY (id);
ALTER TABLE public.consultancy_attachments ADD CONSTRAINT consultancy_attachments_pkey PRIMARY KEY (id);
ALTER TABLE public.consultancy_contents ADD CONSTRAINT consultancy_contents_pkey PRIMARY KEY (id);
ALTER TABLE public.consultancy_groups ADD CONSTRAINT consultancy_groups_pkey PRIMARY KEY (id);
ALTER TABLE public.consultancy_progress ADD CONSTRAINT consultancy_progress_pkey PRIMARY KEY (id);
ALTER TABLE public.content_attachments ADD CONSTRAINT content_attachments_pkey PRIMARY KEY (id);
ALTER TABLE public.content_progress ADD CONSTRAINT content_progress_pkey PRIMARY KEY (id);
ALTER TABLE public.contents ADD CONSTRAINT contents_pkey PRIMARY KEY (id);
ALTER TABLE public.directory_categories ADD CONSTRAINT directory_categories_pkey PRIMARY KEY (id);
ALTER TABLE public.directory_profiles ADD CONSTRAINT directory_profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_pkey PRIMARY KEY (id);
ALTER TABLE public.extra_session_access ADD CONSTRAINT extra_session_access_pkey PRIMARY KEY (id);
ALTER TABLE public.extra_session_attachments ADD CONSTRAINT extra_session_attachments_pkey PRIMARY KEY (id);
ALTER TABLE public.extra_session_contents ADD CONSTRAINT extra_session_contents_pkey PRIMARY KEY (id);
ALTER TABLE public.extra_session_progress ADD CONSTRAINT extra_session_progress_pkey PRIMARY KEY (id);
ALTER TABLE public.extra_sessions ADD CONSTRAINT extra_sessions_pkey PRIMARY KEY (id);
ALTER TABLE public.member_module_access ADD CONSTRAINT member_module_access_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_access ADD CONSTRAINT mentorship_access_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_attachments ADD CONSTRAINT mentorship_attachments_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_contents ADD CONSTRAINT mentorship_contents_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_groups ADD CONSTRAINT mentorship_groups_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_individual_access ADD CONSTRAINT mentorship_individual_access_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_individual_attachments ADD CONSTRAINT mentorship_individual_attachments_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_individual_contents ADD CONSTRAINT mentorship_individual_contents_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_individual_groups ADD CONSTRAINT mentorship_individual_groups_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_individual_progress ADD CONSTRAINT mentorship_individual_progress_pkey PRIMARY KEY (id);
ALTER TABLE public.mentorship_progress ADD CONSTRAINT mentorship_progress_pkey PRIMARY KEY (member_id, content_id);
ALTER TABLE public.modules ADD CONSTRAINT modules_pkey PRIMARY KEY (id);
ALTER TABLE public.platform_settings ADD CONSTRAINT platform_settings_pkey PRIMARY KEY (id);
ALTER TABLE public.power_events ADD CONSTRAINT power_events_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);
ALTER TABLE public.admin_bootstrap_state ADD CONSTRAINT admin_bootstrap_state_id_check CHECK ((id = true));
ALTER TABLE public.admin_bootstrap_state ADD CONSTRAINT admin_bootstrap_state_status_check CHECK ((status = ANY (ARRAY['idle'::text, 'in_progress'::text, 'completed'::text, 'failed'::text])));
ALTER TABLE public.ambassador_module_settings ADD CONSTRAINT ambassador_module_settings_status_check CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text])));
ALTER TABLE public.banners ADD CONSTRAINT banners_placement_check CHECK ((placement = ANY (ARRAY['home'::text, 'module'::text])));
ALTER TABLE public.consultancy_access ADD CONSTRAINT consultancy_access_member_id_group_id_key UNIQUE (member_id, group_id);
ALTER TABLE public.consultancy_progress ADD CONSTRAINT consultancy_progress_user_id_content_id_key UNIQUE (user_id, content_id);
ALTER TABLE public.content_progress ADD CONSTRAINT content_progress_status_check CHECK ((status = ANY (ARRAY['in_progress'::text, 'completed'::text])));
ALTER TABLE public.content_progress ADD CONSTRAINT content_progress_user_id_content_id_key UNIQUE (user_id, content_id);
ALTER TABLE public.directory_categories ADD CONSTRAINT directory_categories_slug_key UNIQUE (slug);
ALTER TABLE public.directory_profiles ADD CONSTRAINT directory_profiles_user_id_key UNIQUE (user_id);
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_event_id_user_id_key UNIQUE (event_id, user_id);
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_status_check CHECK ((status = ANY (ARRAY['registered'::text, 'cancelled'::text])));
ALTER TABLE public.extra_session_access ADD CONSTRAINT extra_session_access_member_id_session_id_key UNIQUE (member_id, session_id);
ALTER TABLE public.extra_session_progress ADD CONSTRAINT extra_session_progress_user_content_key UNIQUE (user_id, content_id);
ALTER TABLE public.member_module_access ADD CONSTRAINT member_module_access_member_id_module_id_key UNIQUE (member_id, module_id);
ALTER TABLE public.mentorship_access ADD CONSTRAINT mentorship_access_member_id_group_id_key UNIQUE (member_id, group_id);
ALTER TABLE public.mentorship_individual_access ADD CONSTRAINT mentorship_individual_access_member_id_group_id_key UNIQUE (member_id, group_id);
ALTER TABLE public.mentorship_individual_progress ADD CONSTRAINT mentorship_individual_progress_member_id_content_id_key UNIQUE (member_id, content_id);
ALTER TABLE public.platform_settings ADD CONSTRAINT singleton_check CHECK ((id = true));
ALTER TABLE public.power_events ADD CONSTRAINT power_events_event_type_check CHECK ((event_type = ANY (ARRAY['presencial'::text, 'online'::text, 'hibrido'::text])));
ALTER TABLE public.power_events ADD CONSTRAINT power_events_status_check CHECK ((status = ANY (ARRAY['active'::text, 'blocked'::text])));
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);
ALTER TABLE public.consultancy_access ADD CONSTRAINT consultancy_access_group_id_fkey FOREIGN KEY (group_id) REFERENCES consultancy_groups(id) ON DELETE CASCADE;
ALTER TABLE public.consultancy_access ADD CONSTRAINT consultancy_access_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.consultancy_attachments ADD CONSTRAINT consultancy_attachments_content_id_fkey FOREIGN KEY (content_id) REFERENCES consultancy_contents(id) ON DELETE CASCADE;
ALTER TABLE public.consultancy_contents ADD CONSTRAINT consultancy_contents_group_id_fkey FOREIGN KEY (group_id) REFERENCES consultancy_groups(id) ON DELETE CASCADE;
ALTER TABLE public.consultancy_progress ADD CONSTRAINT consultancy_progress_content_id_fkey FOREIGN KEY (content_id) REFERENCES consultancy_contents(id) ON DELETE CASCADE;
ALTER TABLE public.consultancy_progress ADD CONSTRAINT consultancy_progress_group_id_fkey FOREIGN KEY (group_id) REFERENCES consultancy_groups(id) ON DELETE CASCADE;
ALTER TABLE public.consultancy_progress ADD CONSTRAINT consultancy_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.content_attachments ADD CONSTRAINT content_attachments_content_id_fkey FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE CASCADE;
ALTER TABLE public.content_progress ADD CONSTRAINT content_progress_content_id_fkey FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE CASCADE;
ALTER TABLE public.content_progress ADD CONSTRAINT content_progress_module_id_fkey FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE;
ALTER TABLE public.content_progress ADD CONSTRAINT content_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.contents ADD CONSTRAINT contents_module_id_fkey FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE;
ALTER TABLE public.directory_profiles ADD CONSTRAINT directory_profiles_category_id_fkey FOREIGN KEY (category_id) REFERENCES directory_categories(id) ON DELETE SET NULL;
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_event_id_fkey FOREIGN KEY (event_id) REFERENCES power_events(id) ON DELETE CASCADE;
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.extra_session_access ADD CONSTRAINT extra_session_access_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.extra_session_access ADD CONSTRAINT extra_session_access_session_id_fkey FOREIGN KEY (session_id) REFERENCES extra_sessions(id) ON DELETE CASCADE;
ALTER TABLE public.extra_session_attachments ADD CONSTRAINT extra_session_attachments_content_id_fkey FOREIGN KEY (content_id) REFERENCES extra_session_contents(id) ON DELETE CASCADE;
ALTER TABLE public.extra_session_contents ADD CONSTRAINT extra_session_contents_session_id_fkey FOREIGN KEY (session_id) REFERENCES extra_sessions(id) ON DELETE CASCADE;
ALTER TABLE public.extra_session_progress ADD CONSTRAINT extra_session_progress_content_id_fkey FOREIGN KEY (content_id) REFERENCES extra_session_contents(id) ON DELETE CASCADE;
ALTER TABLE public.extra_session_progress ADD CONSTRAINT extra_session_progress_session_id_fkey FOREIGN KEY (session_id) REFERENCES extra_sessions(id) ON DELETE CASCADE;
ALTER TABLE public.member_module_access ADD CONSTRAINT member_module_access_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.member_module_access ADD CONSTRAINT member_module_access_module_id_fkey FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_access ADD CONSTRAINT mentorship_access_group_id_fkey FOREIGN KEY (group_id) REFERENCES mentorship_groups(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_access ADD CONSTRAINT mentorship_access_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_attachments ADD CONSTRAINT mentorship_attachments_content_id_fkey FOREIGN KEY (content_id) REFERENCES mentorship_contents(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_contents ADD CONSTRAINT mentorship_contents_group_id_fkey FOREIGN KEY (group_id) REFERENCES mentorship_groups(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_individual_access ADD CONSTRAINT mentorship_individual_access_group_id_fkey FOREIGN KEY (group_id) REFERENCES mentorship_individual_groups(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_individual_access ADD CONSTRAINT mentorship_individual_access_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_individual_attachments ADD CONSTRAINT mentorship_individual_attachments_content_id_fkey FOREIGN KEY (content_id) REFERENCES mentorship_individual_contents(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_individual_contents ADD CONSTRAINT mentorship_individual_contents_group_id_fkey FOREIGN KEY (group_id) REFERENCES mentorship_individual_groups(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_individual_progress ADD CONSTRAINT mentorship_individual_progress_content_id_fkey FOREIGN KEY (content_id) REFERENCES mentorship_individual_contents(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_individual_progress ADD CONSTRAINT mentorship_individual_progress_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_progress ADD CONSTRAINT mentorship_progress_content_id_fkey FOREIGN KEY (content_id) REFERENCES mentorship_contents(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_progress ADD CONSTRAINT mentorship_progress_group_id_fkey FOREIGN KEY (group_id) REFERENCES mentorship_groups(id) ON DELETE CASCADE;
ALTER TABLE public.mentorship_progress ADD CONSTRAINT mentorship_progress_user_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- ============ INDEXES (non constraint-backed) ============
CREATE INDEX banners_placement_active_idx ON public.banners USING btree (placement, active, "position");
CREATE INDEX idx_content_attachments_content ON public.content_attachments USING btree (content_id, "position");
CREATE INDEX idx_content_progress_user_last_seen ON public.content_progress USING btree (user_id, last_seen_at DESC);
CREATE INDEX idx_content_progress_user_module ON public.content_progress USING btree (user_id, module_id);
CREATE INDEX idx_directory_profiles_category ON public.directory_profiles USING btree (category_id);
CREATE INDEX idx_directory_profiles_status ON public.directory_profiles USING btree (status);

-- ============ FUNCTIONS / RPC ============
-- cancel_power_event_registration(uuid)
CREATE OR REPLACE FUNCTION public.cancel_power_event_registration(p_event_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    UPDATE public.event_registrations
    SET 
        status = 'cancelled',
        cancellation_date = now(),
        updated_at = now()
    WHERE event_id = p_event_id 
      AND user_id = v_user_id
      AND status = 'registered';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Inscrição ativa não encontrada para este evento';
    END IF;
END;
$function$
;

-- claim_admin_bootstrap(uuid)
CREATE OR REPLACE FUNCTION public.claim_admin_bootstrap(p_attempt_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_current_status text;
  v_locked_at timestamptz;
  v_admin_exists boolean;
BEGIN
  -- 1. Acquire row lock
  SELECT status, locked_at INTO v_current_status, v_locked_at
  FROM public.admin_bootstrap_state
  WHERE id = true
  FOR UPDATE;

  -- 2. Check if admin already exists
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'
  ) INTO v_admin_exists;

  -- Rule: Admin exists -> Always completed, refuse claim
  IF v_admin_exists THEN
    UPDATE public.admin_bootstrap_state
    SET status = 'completed',
        completed_at = COALESCE(completed_at, now()),
        updated_at = now()
    WHERE id = true;
    RETURN false;
  END IF;

  -- Rule: FAILED state -> Requires manual intervention, refuse claim
  IF v_current_status = 'failed' THEN
    RETURN false;
  END IF;

  -- Rule: COMPLETED state but no admin -> Inconsistency, requires manual check
  IF v_current_status = 'completed' THEN
    RETURN false;
  END IF;

  -- Rule: IN_PROGRESS and recent lease (< 5 mins) -> Busy, refuse claim
  IF v_current_status = 'in_progress' AND v_locked_at > (now() - interval '5 minutes') THEN
    RETURN false;
  END IF;

  -- Otherwise (idle OR expired in_progress) -> Claim allowed
  UPDATE public.admin_bootstrap_state
  SET status = 'in_progress',
      attempt_id = p_attempt_id,
      locked_at = now(),
      updated_at = now()
  WHERE id = true;

  RETURN true;
END;
$function$
;

-- complete_admin_bootstrap(uuid)
CREATE OR REPLACE FUNCTION public.complete_admin_bootstrap(p_attempt_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_admin_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'
  ) INTO v_admin_exists;

  IF NOT v_admin_exists THEN
    RETURN false;
  END IF;

  UPDATE public.admin_bootstrap_state
  SET status = 'completed',
      completed_at = now(),
      attempt_id = null,
      updated_at = now()
  WHERE id = true AND attempt_id = p_attempt_id;

  RETURN FOUND;
END;
$function$
;

-- get_daily_new_members_count(integer)
CREATE OR REPLACE FUNCTION public.get_daily_new_members_count(days_limit integer DEFAULT 30)
 RETURNS TABLE(day date, count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    WITH date_series AS (
        SELECT generate_series(
            current_date - (days_limit - 1) * interval '1 day',
            current_date,
            interval '1 day'
        )::date AS d
    )
    SELECT
        ds.d as day,
        count(p.id) as count
    FROM date_series ds
    LEFT JOIN profiles p ON p.created_at::date = ds.d
    GROUP BY ds.d
    ORDER BY ds.d ASC;
END;
$function$
;

-- grant_module_to_all_members()
CREATE OR REPLACE FUNCTION public.grant_module_to_all_members()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO public.member_module_access (member_id, module_id, granted)
    SELECT p.id, NEW.id, true FROM public.profiles p
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $function$
;

-- handle_new_user()
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'member')
  ON CONFLICT DO NOTHING;
  INSERT INTO public.member_module_access (member_id, module_id, granted)
  SELECT NEW.id, m.id, true FROM public.modules m WHERE m.status = 'published'
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $function$
;

-- handle_updated_at()
CREATE OR REPLACE FUNCTION public.handle_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$
;

-- has_role(uuid,app_role)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$function$
;

-- is_active(uuid)
CREATE OR REPLACE FUNCTION public.is_active(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND status = 'active');
$function$
;

-- register_for_power_event(uuid)
CREATE OR REPLACE FUNCTION public.register_for_power_event(p_event_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_user_id UUID;
    v_event_status TEXT;
    v_event_date TIMESTAMP WITH TIME ZONE;
    v_reg_start TIMESTAMP WITH TIME ZONE;
    v_reg_end TIMESTAMP WITH TIME ZONE;
    v_participant_limit INTEGER;
    v_current_count INTEGER;
    v_existing_status TEXT;
BEGIN
    -- Validate User
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Lock the event row to prevent race conditions on participant_limit
    SELECT 
        status, 
        event_date, 
        registration_start, 
        registration_end, 
        participant_limit
    INTO 
        v_event_status, 
        v_event_date, 
        v_reg_start, 
        v_reg_end, 
        v_participant_limit
    FROM public.power_events
    WHERE id = p_event_id AND deleted_at IS NULL
    FOR UPDATE;

    -- Validate Event Existence
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Evento não encontrado';
    END IF;

    -- Validate Event Status
    IF v_event_status != 'active' THEN
        RAISE EXCEPTION 'Este evento está bloqueado ou indisponível';
    END IF;

    -- Validate Event Date
    IF v_event_date < now() THEN
        RAISE EXCEPTION 'Este evento já encerrou';
    END IF;

    -- Validate Registration Window
    IF v_reg_start IS NOT NULL AND now() < v_reg_start THEN
        RAISE EXCEPTION 'As inscrições ainda não começaram';
    END IF;

    IF v_reg_end IS NOT NULL AND now() > v_reg_end THEN
        RAISE EXCEPTION 'As inscrições para este evento foram encerradas';
    END IF;

    -- Check existing registration
    SELECT status INTO v_existing_status
    FROM public.event_registrations
    WHERE event_id = p_event_id AND user_id = v_user_id;

    IF FOUND AND v_existing_status = 'registered' THEN
        RAISE EXCEPTION 'Você já está inscrito neste evento';
    END IF;

    -- Validate Participant Limit
    IF v_participant_limit IS NOT NULL THEN
        SELECT COUNT(*) INTO v_current_count
        FROM public.event_registrations
        WHERE event_id = p_event_id AND status = 'registered';

        IF v_current_count >= v_participant_limit THEN
            RAISE EXCEPTION 'Vagas esgotadas para este evento';
        END IF;
    END IF;

    -- Perform Registration (UPSERT)
    INSERT INTO public.event_registrations (
        event_id, 
        user_id, 
        status, 
        registration_date, 
        cancellation_date, 
        updated_at
    )
    VALUES (
        p_event_id, 
        v_user_id, 
        'registered', 
        now(), 
        NULL, 
        now()
    )
    ON CONFLICT (event_id, user_id)
    DO UPDATE SET
        status = 'registered',
        registration_date = now(),
        cancellation_date = NULL,
        updated_at = now();
END;
$function$
;

-- release_admin_bootstrap(uuid,boolean)
CREATE OR REPLACE FUNCTION public.release_admin_bootstrap(p_attempt_id uuid, p_mark_failed boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.admin_bootstrap_state
  SET status = CASE WHEN p_mark_failed THEN 'failed' ELSE 'idle' END,
      attempt_id = null,
      locked_at = NULL,
      updated_at = now()
  WHERE id = true AND attempt_id = p_attempt_id;
END;
$function$
;

-- reset_admin_bootstrap_state()
CREATE OR REPLACE FUNCTION public.reset_admin_bootstrap_state()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_admin_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'
  ) INTO v_admin_exists;

  -- Reset only if no admin exists to prevent accidental override of a valid system
  IF v_admin_exists THEN
    RAISE EXCEPTION 'Cannot reset bootstrap state: administrator already exists.';
  END IF;

  UPDATE public.admin_bootstrap_state
  SET status = 'idle',
      attempt_id = null,
      locked_at = null,
      completed_at = null,
      updated_at = now()
  WHERE id = true;
END;
$function$
;

-- update_updated_at_column()
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $function$
;

-- ============ TRIGGERS (public) ============
CREATE TRIGGER update_banners_updated_at BEFORE UPDATE ON public.banners FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_content_attachments_updated_at BEFORE UPDATE ON public.content_attachments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER content_progress_set_updated_at BEFORE UPDATE ON public.content_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_contents_updated BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_directory_categories_updated BEFORE UPDATE ON public.directory_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_directory_profiles_updated BEFORE UPDATE ON public.directory_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER on_event_registrations_updated BEFORE UPDATE ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER extra_session_progress_set_updated_at BEFORE UPDATE ON public.extra_session_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER on_module_published AFTER INSERT OR UPDATE OF status ON public.modules FOR EACH ROW EXECUTE FUNCTION grant_module_to_all_members();
CREATE TRIGGER trg_modules_updated BEFORE UPDATE ON public.modules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER on_power_events_updated BEFORE UPDATE ON public.power_events FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============ AUTH HOOK (trigger only; auth.users itself is provided by Supabase) ============
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============ GRANTS (Data API access) ============
GRANT SELECT ON public.admin_bootstrap_state TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.admin_bootstrap_state TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.ambassador_module_settings TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.ambassador_module_settings TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.ambassador_module_settings TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.banners TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.banners TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.banners TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_access TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_access TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_access TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_attachments TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_attachments TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_attachments TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_contents TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_contents TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_contents TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_groups TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_groups TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_groups TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_progress TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_progress TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.consultancy_progress TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.content_attachments TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.content_attachments TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.content_attachments TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.content_progress TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.content_progress TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.content_progress TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.contents TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.contents TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.contents TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.directory_categories TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.directory_categories TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.directory_categories TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.directory_profiles TO anon;
GRANT MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE ON public.directory_profiles TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.directory_profiles TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.event_registrations TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.event_registrations TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.event_registrations TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_access TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_access TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_access TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_attachments TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_attachments TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_attachments TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_contents TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_contents TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_contents TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_progress TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_progress TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_session_progress TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, TRIGGER, TRUNCATE, UPDATE ON public.extra_sessions TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_sessions TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.extra_sessions TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.member_module_access TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.member_module_access TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.member_module_access TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_access TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_access TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_access TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_attachments TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_attachments TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_attachments TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_contents TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_contents TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_contents TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_groups TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_groups TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_groups TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_access TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_access TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_access TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_attachments TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_attachments TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_attachments TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_contents TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_contents TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_contents TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_groups TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_groups TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_groups TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_progress TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_progress TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_individual_progress TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_progress TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_progress TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.mentorship_progress TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.modules TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.modules TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.modules TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.platform_settings TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.platform_settings TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.platform_settings TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.power_events TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.power_events TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.power_events TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.profiles TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.profiles TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.profiles TO service_role;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.user_roles TO anon;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.user_roles TO authenticated;
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.user_roles TO service_role;

-- ---- FUNCTION EXECUTE grants ----
-- NOTE: default PUBLIC EXECUTE was revoked on these functions in the live database.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cancel_power_event_registration(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_power_event_registration(uuid) TO postgres;
GRANT EXECUTE ON FUNCTION cancel_power_event_registration(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION claim_admin_bootstrap(uuid) TO postgres;
GRANT EXECUTE ON FUNCTION claim_admin_bootstrap(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION complete_admin_bootstrap(uuid) TO postgres;
GRANT EXECUTE ON FUNCTION complete_admin_bootstrap(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION get_daily_new_members_count(integer) TO postgres;
GRANT EXECUTE ON FUNCTION get_daily_new_members_count(integer) TO service_role;
GRANT EXECUTE ON FUNCTION grant_module_to_all_members() TO postgres;
GRANT EXECUTE ON FUNCTION grant_module_to_all_members() TO service_role;
GRANT EXECUTE ON FUNCTION handle_new_user() TO postgres;
GRANT EXECUTE ON FUNCTION handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION handle_updated_at() TO postgres;
GRANT EXECUTE ON FUNCTION handle_updated_at() TO service_role;
GRANT EXECUTE ON FUNCTION has_role(uuid,app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION has_role(uuid,app_role) TO postgres;
GRANT EXECUTE ON FUNCTION has_role(uuid,app_role) TO service_role;
GRANT EXECUTE ON FUNCTION is_active(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_active(uuid) TO postgres;
GRANT EXECUTE ON FUNCTION is_active(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION register_for_power_event(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION register_for_power_event(uuid) TO postgres;
GRANT EXECUTE ON FUNCTION register_for_power_event(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION release_admin_bootstrap(uuid,boolean) TO postgres;
GRANT EXECUTE ON FUNCTION release_admin_bootstrap(uuid,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION reset_admin_bootstrap_state() TO postgres;
GRANT EXECUTE ON FUNCTION reset_admin_bootstrap_state() TO service_role;
GRANT EXECUTE ON FUNCTION update_updated_at_column() TO postgres;
GRANT EXECUTE ON FUNCTION update_updated_at_column() TO service_role;

-- ============ ROW LEVEL SECURITY ============
ALTER TABLE public.admin_bootstrap_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambassador_module_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultancy_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.directory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.directory_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_session_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_session_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_session_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_session_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_module_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_individual_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_individual_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_individual_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_individual_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_individual_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.power_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============ POLICIES (public) ============
CREATE POLICY "Admins can view bootstrap state" ON public.admin_bootstrap_state AS PERMISSIVE FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can manage settings" ON public.ambassador_module_settings AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can view settings" ON public.ambassador_module_settings AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Admins manage banners" ON public.banners AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated can read active banners" ON public.banners AS PERMISSIVE FOR SELECT TO authenticated
  USING (((active = true) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can do everything on consultancy_access" ON public.consultancy_access AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can see their own consultancy_access" ON public.consultancy_access AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "Admins can manage consultancy_attachments" ON public.consultancy_attachments AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can view granted consultancy attachments" ON public.consultancy_attachments AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM ((consultancy_contents cc
     JOIN consultancy_groups cg ON ((cg.id = cc.group_id)))
     JOIN consultancy_access ca ON ((ca.group_id = cg.id)))
  WHERE ((cc.id = consultancy_attachments.content_id) AND (cc.status = 'published'::text) AND (cg.status = 'published'::text) AND (ca.member_id = auth.uid()) AND (ca.granted = true)))));
CREATE POLICY "Admins can manage consultancy_contents" ON public.consultancy_contents AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read granted consultancy contents" ON public.consultancy_contents AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::text) AND (EXISTS ( SELECT 1
   FROM (consultancy_groups cg
     JOIN consultancy_access ca ON ((ca.group_id = cg.id)))
  WHERE ((cg.id = consultancy_contents.group_id) AND (cg.status = 'published'::text) AND (ca.member_id = auth.uid()) AND (ca.granted = true))))));
CREATE POLICY "Allow members to view published groups" ON public.consultancy_groups AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::text) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Users can manage own consultancy progress" ON public.consultancy_progress AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = user_id))
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can manage their own consultancy progress" ON public.consultancy_progress AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = user_id))
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "attachments admin all" ON public.content_attachments AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "attachments member select" ON public.content_attachments AS PERMISSIVE FOR SELECT TO authenticated
  USING ((is_active(auth.uid()) AND (EXISTS ( SELECT 1
   FROM ((contents c
     JOIN modules m ON ((m.id = c.module_id)))
     JOIN member_module_access a ON ((a.module_id = c.module_id)))
  WHERE ((c.id = content_attachments.content_id) AND (c.status = 'published'::content_status) AND (m.status = 'published'::module_status) AND (a.member_id = auth.uid()) AND (a.granted = true))))));
CREATE POLICY "Users delete own progress" ON public.content_progress AS PERMISSIVE FOR DELETE TO authenticated
  USING ((auth.uid() = user_id));
CREATE POLICY "Users insert own progress" ON public.content_progress AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users read own progress" ON public.content_progress AS PERMISSIVE FOR SELECT TO authenticated
  USING (((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Users update own progress" ON public.content_progress AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((auth.uid() = user_id))
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "contents admin all" ON public.contents AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "contents member select" ON public.contents AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::content_status) AND is_active(auth.uid()) AND (EXISTS ( SELECT 1
   FROM (member_module_access a
     JOIN modules m ON ((m.id = a.module_id)))
  WHERE ((a.module_id = contents.module_id) AND (a.member_id = auth.uid()) AND (a.granted = true) AND (m.status = 'published'::module_status))))));
CREATE POLICY "categories admin" ON public.directory_categories AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "categories read" ON public.directory_categories AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "directory admin" ON public.directory_profiles AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "directory read" ON public.directory_profiles AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'approved'::directory_status) OR (user_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can manage registrations" ON public.event_registrations AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can view their own registrations" ON public.event_registrations AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = user_id));
CREATE POLICY "Admins can do everything on extra_session_access" ON public.extra_session_access AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can see their own extra_session_access" ON public.extra_session_access AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "Admins can manage extra_session_attachments" ON public.extra_session_attachments AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read attachments of granted extra sessions" ON public.extra_session_attachments AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM ((extra_session_contents esc
     JOIN extra_sessions es ON ((es.id = esc.session_id)))
     JOIN extra_session_access esa ON ((esa.session_id = es.id)))
  WHERE ((esc.id = extra_session_attachments.content_id) AND (esc.status = 'published'::text) AND (es.status = 'published'::text) AND (esa.member_id = auth.uid()) AND (esa.granted = true)))));
CREATE POLICY "Admins can manage extra_session_contents" ON public.extra_session_contents AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read contents of granted extra sessions" ON public.extra_session_contents AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::text) AND (EXISTS ( SELECT 1
   FROM (extra_sessions es
     JOIN extra_session_access esa ON ((esa.session_id = es.id)))
  WHERE ((es.id = extra_session_contents.session_id) AND (es.status = 'published'::text) AND (esa.member_id = auth.uid()) AND (esa.granted = true))))));
CREATE POLICY "Members create own extra session progress" ON public.extra_session_progress AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Members delete own extra session progress" ON public.extra_session_progress AS PERMISSIVE FOR DELETE TO authenticated
  USING ((auth.uid() = user_id));
CREATE POLICY "Members read own extra session progress" ON public.extra_session_progress AS PERMISSIVE FOR SELECT TO authenticated
  USING (((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Members update own extra session progress" ON public.extra_session_progress AS PERMISSIVE FOR UPDATE TO authenticated
  USING ((auth.uid() = user_id))
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Admins can manage extra_sessions" ON public.extra_sessions AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read granted published extra sessions" ON public.extra_sessions AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::text) AND (EXISTS ( SELECT 1
   FROM extra_session_access esa
  WHERE ((esa.member_id = auth.uid()) AND (esa.session_id = extra_sessions.id) AND (esa.granted = true))))));
CREATE POLICY "access admin all" ON public.member_module_access AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "access self select" ON public.member_module_access AS PERMISSIVE FOR SELECT TO authenticated
  USING ((member_id = auth.uid()));
CREATE POLICY "Admins full access on mentorship_access" ON public.mentorship_access AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read their own mentorship_access" ON public.mentorship_access AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "Members can see their own mentorship_access" ON public.mentorship_access AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "Admins can manage attachments" ON public.mentorship_attachments AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can manage mentorship_attachments" ON public.mentorship_attachments AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can view granted mentorship attachments" ON public.mentorship_attachments AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM ((mentorship_contents mc
     JOIN mentorship_groups mg ON ((mg.id = mc.group_id)))
     JOIN mentorship_access ma ON ((ma.group_id = mg.id)))
  WHERE ((mc.id = mentorship_attachments.content_id) AND (mc.status = 'published'::text) AND (mg.status = 'published'::text) AND (ma.member_id = auth.uid()) AND (ma.granted = true)))));
CREATE POLICY "Admins can manage contents" ON public.mentorship_contents AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can manage mentorship_contents" ON public.mentorship_contents AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read granted mentorship contents" ON public.mentorship_contents AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::text) AND (EXISTS ( SELECT 1
   FROM (mentorship_groups mg
     JOIN mentorship_access ma ON ((ma.group_id = mg.id)))
  WHERE ((mg.id = mentorship_contents.group_id) AND (mg.status = 'published'::text) AND (ma.member_id = auth.uid()) AND (ma.granted = true))))));
CREATE POLICY "Admins can manage groups" ON public.mentorship_groups AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Public groups are viewable by authenticated" ON public.mentorship_groups AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::text) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can do everything on mentorship_individual_access" ON public.mentorship_individual_access AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can see their own mentorship_individual_access" ON public.mentorship_individual_access AS PERMISSIVE FOR SELECT TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "Admins can manage mentorship_individual_attachments" ON public.mentorship_individual_attachments AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read mentorship_individual_attachments of granted g" ON public.mentorship_individual_attachments AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM (mentorship_individual_contents cont
     JOIN mentorship_individual_access acc ON ((acc.group_id = cont.group_id)))
  WHERE ((cont.id = mentorship_individual_attachments.content_id) AND (acc.member_id = auth.uid()) AND (acc.granted = true)))));
CREATE POLICY "Admins can manage mentorship_individual_contents" ON public.mentorship_individual_contents AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read mentorship_individual_contents of granted grou" ON public.mentorship_individual_contents AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM mentorship_individual_access acc
  WHERE ((acc.member_id = auth.uid()) AND (acc.group_id = mentorship_individual_contents.group_id) AND (acc.granted = true)))));
CREATE POLICY "Admins can manage mentorship_individual_groups" ON public.mentorship_individual_groups AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can read granted mentorship_individual_groups" ON public.mentorship_individual_groups AS PERMISSIVE FOR SELECT TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM mentorship_individual_access acc
  WHERE ((acc.member_id = auth.uid()) AND (acc.group_id = mentorship_individual_groups.id) AND (acc.granted = true)))));
CREATE POLICY "Admins can view all mentorship_individual_progress" ON public.mentorship_individual_progress AS PERMISSIVE FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can manage their own mentorship_individual_progress" ON public.mentorship_individual_progress AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = member_id))
  WITH CHECK ((auth.uid() = member_id));
CREATE POLICY "Admins can manage progress" ON public.mentorship_progress AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Members can manage their own progress" ON public.mentorship_progress AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "Users can manage own mentorship progress" ON public.mentorship_progress AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = member_id))
  WITH CHECK ((auth.uid() = member_id));
CREATE POLICY "Users can manage their own mentorship progress" ON public.mentorship_progress AS PERMISSIVE FOR ALL TO authenticated
  USING ((auth.uid() = member_id));
CREATE POLICY "modules admin all" ON public.modules AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "modules member select" ON public.modules AS PERMISSIVE FOR SELECT TO authenticated
  USING (((status = 'published'::module_status) AND is_active(auth.uid()) AND (EXISTS ( SELECT 1
   FROM member_module_access a
  WHERE ((a.module_id = modules.id) AND (a.member_id = auth.uid()) AND (a.granted = true))))));
CREATE POLICY "Only developers can insert platform settings" ON public.platform_settings AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'developer'::app_role));
CREATE POLICY "Only developers can update platform settings" ON public.platform_settings AS PERMISSIVE FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'developer'::app_role))
  WITH CHECK (has_role(auth.uid(), 'developer'::app_role));
CREATE POLICY "Public read access for platform settings" ON public.platform_settings AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Admins can manage power_events" ON public.power_events AS PERMISSIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated users can view non-deleted power_events" ON public.power_events AS PERMISSIVE FOR SELECT TO authenticated
  USING ((deleted_at IS NULL));
CREATE POLICY "profiles admin delete" ON public.profiles AS PERMISSIVE FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "profiles admin insert" ON public.profiles AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "profiles self select" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated
  USING (((auth.uid() = id) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "profiles self update" ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((auth.uid() = id) OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "roles self read" ON public.user_roles AS PERMISSIVE FOR SELECT TO authenticated
  USING (((user_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role)));

