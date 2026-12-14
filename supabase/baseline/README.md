# White Label Base 1.0 — Instalação da Baseline

Esta pasta contém a instalação limpa da plataforma em um **Supabase novo e vazio**.
Ela substitui o histórico antigo de migrations (mantido apenas como legado).

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `001_white_label_schema.sql` | Enums, tabelas, constraints, indexes, functions/RPC, triggers, grants, RLS e policies |
| `002_white_label_storage.sql` | Buckets `avatars`, `content`, `module-covers`, `platform-branding` + policies |
| `003_white_label_seed.sql` | Registros técnicos neutros mínimos (branding, bootstrap, config de parceiros) + 4 módulos demonstrativos com capas neutras |
| `004_navigation_labels.sql` | Colunas de nomenclaturas de navegação (`nav_*_label`) em `platform_settings` — idempotente |
| `005_area_subtitles.sql` | Colunas de textos estruturais das áreas (`nav_*_subtitle`) em `platform_settings` — idempotente |

## Passo a passo

1. **Criar um projeto Supabase novo** (vazio, sem migrations anteriores).
2. **Executar `001_white_label_schema.sql`** no SQL Editor. Cria toda a estrutura.
3. **Executar `002_white_label_storage.sql`**. Cria os buckets privados e as policies de storage.
4. **Executar `003_white_label_seed.sql`**. Insere apenas os registros singleton necessários.
4b. **Executar `004_navigation_labels.sql`** e **`005_area_subtitles.sql`** (necessário apenas em instalações criadas antes desta versão; o `001` já inclui as colunas).
5. **Configurar as environment variables** da aplicação:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` (anon/publishable)
   - `VITE_SUPABASE_PROJECT_ID`
   - `SUPABASE_URL` (server-side)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side, secreto)
   - `APP_URL` (URL pública da aplicação, usada nos convites e reset de senha)
   - `ADMIN_BOOTSTRAP_TOKEN` (token secreto que habilita o provisionamento inicial)
6. **Criar o primeiro developer/admin**:
   - Acesse `/setup-admin` na aplicação.
   - Informe nome, e-mail, senha e o `ADMIN_BOOTSTRAP_TOKEN`.
   - O fluxo cria o usuário no Auth, o perfil e os papéis `member`, `admin` e `developer` automaticamente (sem SQL manual).
   - Depois disso remova ou rotacione o `ADMIN_BOOTSTRAP_TOKEN`.

## Observações

- Nenhum dado de cliente é incluído: sem usuários, conteúdos, módulos, eventos, parceiros ou progresso.
- O seed cria 4 módulos demonstrativos (`Módulo 01`, `Módulo 02`, `Módulo 03`, `Conteúdo Especial`) com capas neutras servidas pela aplicação em `/defaults/*.webp`. O admin pode renomear, editar, trocar a capa ou excluir esses módulos livremente.
- Para hospedar as capas no Storage, envie os arquivos para `module-covers/defaults/` e troque `cover_image_url` por `storage://module-covers/defaults/<arquivo>.webp`.
- Os buckets são privados; o acesso é feito por URLs assinadas conforme as policies.
