import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { resolveStorageUrl, resolveStorageUrls } from "@/lib/storage-url";
import { Download, PlayCircle, FileText, Presentation, Image as ImageIcon, Video, File, CheckCircle2, Circle, PlayCircle as Play, ShieldAlert } from "lucide-react";
import { contentTypeLabel, type ContentType } from "@/lib/content-types";
import { computeModuleProgress, fetchAllProgress } from "@/lib/progress";
import { toDisplayImageUrl } from "@/lib/drive";
import { FALLBACK_MODULE_COVER, handleCoverError } from "@/lib/default-covers";
import { Route as AuthRoute } from "./route";
import { BannerCarousel } from "./inicio";
import type { Database } from "@/integrations/supabase/types";

type BannerRow = Database["public"]["Tables"]["banners"]["Row"];

function moduleQuery(id: string, userId: string) {
  return queryOptions({
    queryKey: ["member", "module", id, userId],
    queryFn: async () => {
      const [{ data: mod, error: e1 }, { data: contents, error: e2 }, progress, { data: banners }] = await Promise.all([
        supabase.from("modules").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("contents")
          .select("*")
          .eq("module_id", id)
          .order("position", { ascending: true })
          .order("title", { ascending: true }),
        fetchAllProgress(userId),
        supabase
          .from("banners")
          .select("*")
          .eq("active", true)
          .eq("placement", "module")
          .order("position", { ascending: true }),
      ]);
      if (e1) throw new Error(e1.message);
      if (e2) throw new Error(e2.message);
      if (!mod) throw notFound();
      const sorted = [...(contents ?? [])].sort((a, b) => {
        if ((a.position ?? 0) !== (b.position ?? 0)) return (a.position ?? 0) - (b.position ?? 0);
        return a.title.localeCompare(b.title, "pt-BR", { numeric: true, sensitivity: "base" });
      });
      return { module: mod, contents: sorted, progress, banners: (banners ?? []) as BannerRow[] };
    },
  });
}

export const Route = createFileRoute("/_authenticated/modulo/$id")({
  ssr: false,
  loader: ({ context, params }) => {
    const c = context as { queryClient: import("@tanstack/react-query").QueryClient; userId: string };
    c.queryClient.ensureQueryData(moduleQuery(params.id, c.userId));
  },
  component: ModulePage,
  notFoundComponent: () => (
    <div className="min-h-screen bg-background grid place-items-center px-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          <div className="rounded-2xl bg-primary/10 p-4 ring-1 ring-primary/20">
            <ShieldAlert size={40} className="text-primary" />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Acesso negado</h2>
          <p className="text-muted-foreground">
            Você não tem acesso a este item ou ele ainda não foi liberado para o seu perfil.
          </p>
        </div>
        <Link to="/inicio" className="btn-primary w-fit mx-auto">
          Voltar para o início
        </Link>
      </div>
    </div>
  ),
  errorComponent: () => (
    <div className="min-h-screen bg-background grid place-items-center px-4">
      <p className="text-destructive">Erro ao carregar detalhes.</p>
    </div>
  ),
  head: () => ({ meta: [{ title: "Detalhes" }] }),
});

function iconFor(t: ContentType) {
  const size = 18;
  switch (t) {
    case "lesson":
    case "support_video":
      return <Video size={size} />;
    case "pdf":
      return <FileText size={size} />;
    case "presentation":
      return <Presentation size={size} />;
    case "image":
      return <ImageIcon size={size} />;
    case "document":
      return <File size={size} />;
    default:
      return <PlayCircle size={size} />;
  }
}

function ModulePage() {
  const { id } = Route.useParams();
  const ctx = AuthRoute.useRouteContext();
  const { data } = useSuspenseQuery(moduleQuery(id, ctx.userId));
  const { module: m, contents, progress, banners } = data;
  const [resolvedBanners, setResolvedBanners] = useState<Record<string, string>>({});
  const [resolvedCover, setResolvedCover] = useState<string | null>(null);

  useEffect(() => {
    async function resolveUrls() {
      const bannerUrls = banners.map(b => b.image_url).filter(Boolean);
      const allUrls = [...bannerUrls, m.cover_image_url].filter(Boolean) as string[];
      
      if (allUrls.length > 0) {
        const mapping = await resolveStorageUrls(allUrls);
        
        const bannerMapping: Record<string, string> = {};
        banners.forEach(b => {
          if (b.image_url && mapping[b.image_url]) {
            bannerMapping[b.image_url] = mapping[b.image_url];
          }
        });
        setResolvedBanners(bannerMapping);
        
        if (m.cover_image_url && mapping[m.cover_image_url]) {
          setResolvedCover(mapping[m.cover_image_url]);
        }
      }
    }
    resolveUrls();
  }, [banners, m.cover_image_url]);


  const stats = computeModuleProgress(contents.map((c) => c.id), progress);
  const progressMap = new Map(progress.map((p) => [p.content_id, p]));
  const nextContent =
    contents.find((c) => {
      const p = progressMap.get(c.id);
      return !p || p.status !== "completed";
    }) ?? contents[0];

  return (
    <AppShell
      breadcrumbs={[{ label: "Início", to: "/inicio" }, { label: m.title }]}
    >
      {banners.length > 0 && (
        <section className="mb-6">
          <BannerCarousel banners={banners} resolvedUrls={resolvedBanners} />
        </section>
      )}
      <div className="relative overflow-hidden rounded-3xl border border-border">
        <div className="absolute inset-0">
          {true ? (
            <img
              src={resolvedCover || toDisplayImageUrl(m.cover_image_url) || FALLBACK_MODULE_COVER}
              onError={handleCoverError}
              referrerPolicy="no-referrer"
              alt=""
              className="h-full w-full object-cover opacity-30"
            />
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(135deg, color-mix(in oklch, var(--color-primary) 12%, var(--color-surface-2)), var(--color-background) 75%)",
            }}
          />
        </div>
        <div className="relative grid gap-6 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_320px] items-center">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-primary/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              Item
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold">{m.title}</h1>
            {m.description && (
              <p className="mt-3 text-muted-foreground whitespace-pre-wrap max-w-2xl">{m.description}</p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2.5 py-1">
                {contents.length} conteúdo(s)
              </span>
              {stats.total > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2.5 py-1">
                  {stats.completed}/{stats.total} concluídas
                </span>
              )}
            </div>
            {nextContent && (
              <Link
                to="/conteudo/$id"
                params={{ id: nextContent.id }}
                className="btn-primary mt-6 w-fit"
              >
                <PlayCircle size={18} />
                {stats.completed === 0 ? "Começar agora" : stats.percent === 100 ? "Revisitar aulas" : "Continuar agora"}
              </Link>
            )}
          </div>

          <div className="surface-card p-5 bg-surface-2/80 backdrop-blur">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Seu progresso</p>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold gold-text">{stats.percent}%</span>
              <span className="text-xs text-muted-foreground">concluído</span>
            </div>
            <div className="progress-track mt-3">
              <div className="progress-fill" style={{ width: `${stats.percent}%` }} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {stats.completed} de {stats.total} aulas marcadas como concluídas.
            </p>
          </div>
        </div>
      </div>

      <section className="mt-8 space-y-3">
        <h2 className="text-sm uppercase tracking-[0.18em] text-muted-foreground font-semibold">
          Aulas e materiais
        </h2>
        {contents.length === 0 && (
          <div className="surface-card p-8 text-center text-muted-foreground">
            Nenhum conteúdo publicado aqui ainda.
          </div>
        )}
        <ul className="grid gap-2">
          {contents.map((c, idx) => {
            const p = progressMap.get(c.id);
            const done = p?.status === "completed";
            const started = p?.status === "in_progress";
            return (
              <li
                key={c.id}
                className={`surface-card surface-hover p-4 flex items-center gap-3 sm:gap-4 min-w-0 ${done ? "border-primary/30" : ""}`}
              >
                <Link
                  to="/conteudo/$id"
                  params={{ id: c.id }}
                  className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1"
                  aria-label={`Abrir ${c.title}`}
                >
                  <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                    done
                      ? "bg-primary/20 text-primary"
                      : started
                        ? "bg-primary/10 text-primary"
                        : "bg-surface-3 text-muted-foreground"
                  }`}
                >
                  {done ? <CheckCircle2 size={18} /> : started ? <Play size={18} /> : iconFor(c.content_type)}
                </span>
                <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                  <p className="font-medium truncate">
                    <span className="text-muted-foreground text-xs mr-2 font-mono">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {c.title}
                  </p>
                  <div className="flex flex-col gap-1.5 max-w-sm">
                    <div className="h-0.5 w-full bg-surface-4 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${done ? 'bg-primary' : started ? 'bg-primary/40' : 'bg-transparent'}`}
                        style={{ width: `${done ? 100 : 0}%` }}
                      />
                    </div>
                    <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground truncate flex items-center gap-2">
                      <span className="opacity-70">{contentTypeLabel(c.content_type)}</span>
                      {c.duration_text && (
                        <span className="opacity-50">· {c.duration_text}</span>
                      )}
                    </p>
                  </div>
                </div>
                </Link>
                <div className="flex items-center gap-2 shrink-0">
                  {c.allow_download && (
                    <a
                      href={c.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-border px-3 h-9 text-xs text-muted-foreground hover:text-foreground hover:bg-surface-3"
                      title="Baixar"
                    >
                      <Download size={14} />
                    </a>
                  )}
                  <Link
                    to="/conteudo/$id"
                    params={{ id: c.id }}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-primary/15 text-primary px-3 h-9 text-xs font-semibold hover:bg-primary/25"
                  >
                    {done ? "Rever" : started ? "Continuar" : "Abrir"}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </AppShell>
  );
}

// Keep the unused import from Circle happy? Not used — safe.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _unused = Circle;