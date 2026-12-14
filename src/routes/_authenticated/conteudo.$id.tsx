import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { resolveStorageUrls } from "@/lib/storage-url";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { ChevronLeft, ChevronRight, Download, ExternalLink, CheckCircle2, Circle, Paperclip, FileText, Film, Play } from "lucide-react";
import { contentTypeLabel, isVideoType } from "@/lib/content-types";
import { videoEmbedUrl, videoThumbnailUrl } from "@/lib/directory";
import { Route as AuthRoute } from "./route";
import { upsertProgress, fetchAllProgress, upsertExtraSessionProgress, fetchExtraSessionProgress, upsertMentorshipProgress, fetchMentorshipProgress, upsertConsultancyProgress, fetchConsultancyProgress } from "@/lib/progress";
import { toast } from "sonner";

function contentQuery(id: string, userId: string) {
  return queryOptions({
    queryKey: ["member", "content", id, userId],
    queryFn: async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const requestedType = searchParams.get('type');

      // First try normal content
      let { data: content, error } = await supabase.from("contents").select("*").eq("id", id).maybeSingle();
      let type: 'normal' | 'extra' | 'mentorship' | 'consultancy' | 'mentorship_individual' = 'normal';
      
      if (!content || requestedType === 'extra') {
        // Try extra session content
        const { data: extra, error: e2 } = await supabase.from("extra_session_contents").select("*").eq("id", id).maybeSingle();
        if (e2) throw new Error(e2.message);
        if (extra) {
          content = extra as any;
          type = 'extra';
        }
      }

      if ((!content || requestedType === 'mentorship') && type === 'normal') {
        // Try mentorship content
        const { data: mentorship, error: e3 } = await supabase.from("mentorship_contents").select("*").eq("id", id).maybeSingle();
        if (e3) throw new Error(e3.message);
        if (mentorship) {
          content = mentorship as any;
          type = 'mentorship';
        }
      }

      if ((!content || requestedType === 'consultancy') && type === 'normal') {
        // Try consultancy content
        const { data: consultancy, error: e4 } = await supabase.from("consultancy_contents" as any).select("*").eq("id", id).maybeSingle();
        if (e4) throw new Error(e4.message);
        if (consultancy) {
          content = consultancy as any;
          type = 'consultancy';
        }
      }

      if ((!content || requestedType === 'mentorship_individual') && type === 'normal') {
        // Try mentorship individual content
        const { data: mentorshipInd, error: e5 } = await supabase.from("mentorship_individual_contents").select("*").eq("id", id).maybeSingle();
        if (e5) throw new Error(e5.message);
        if (mentorshipInd) {
          content = mentorshipInd as any;
          type = 'mentorship_individual';
        }
      }

      if (!content) {
        // If content is not found via RLS, it might be due to lack of access or 404
        throw notFound();
      }

      const filterKey = (type === 'extra' ? "session_id" : (type === 'mentorship' || type === 'mentorship_individual' || type === 'consultancy') ? "group_id" : "module_id") as any;
      const filterVal = type === 'extra' ? (content as any).session_id : (type === 'mentorship' || type === 'mentorship_individual' || type === 'consultancy') ? (content as any).group_id : (content as any).module_id;

      const [
        { data: parent },
        { data: siblings },
        { data: attachments },
        progress
      ] = await Promise.all([
        type === 'extra'
          ? supabase.from("extra_sessions").select("id, title").eq("id", filterVal).maybeSingle()
          : type === 'mentorship'
            ? supabase.from("mentorship_groups").select("id, title").eq("id", filterVal).maybeSingle()
            : type === 'mentorship_individual'
              ? supabase.from("mentorship_individual_groups").select("id, title").eq("id", filterVal).maybeSingle()
              : type === 'consultancy'
                ? supabase.from("consultancy_groups" as any).select("id, title").eq("id", filterVal).maybeSingle()
                : supabase.from("modules").select("id, title").eq("id", filterVal).maybeSingle(),
        (supabase as any)
          .from(
            type === 'extra' 
              ? "extra_session_contents" 
              : type === 'mentorship' 
                ? "mentorship_contents" 
                : type === 'mentorship_individual'
                  ? "mentorship_individual_contents"
                  : type === 'consultancy' 
                    ? "consultancy_contents" 
                    : "contents"
          )
          .select("id, title, position")
          .eq(filterKey, filterVal)
          .order("position", { ascending: true })
          .order("title", { ascending: true }),
        supabase
          .from(
            type === 'extra' 
              ? "extra_session_attachments" 
              : type === 'mentorship' 
                ? "mentorship_attachments" 
                : type === 'mentorship_individual'
                  ? "mentorship_individual_attachments"
                  : type === 'consultancy' 
                    ? ("consultancy_attachments" as any) 
                    : "content_attachments"
          )
          .select("*")
          .eq("content_id", id)
          .order("position", { ascending: true }),
        type === 'extra' 
          ? fetchExtraSessionProgress(userId) 
          : type === 'mentorship' 
            ? fetchMentorshipProgress(userId) 
            : type === 'mentorship_individual'
              ? (async () => {
                  const { data } = await supabase
                    .from("mentorship_individual_progress")
                    .select("*")
                    .eq("member_id", userId);
                  return data || [];
                })()
              : type === 'consultancy' 
                ? fetchConsultancyProgress(userId) 
                : fetchAllProgress(userId),
      ]);

      const sortedSiblings = [...((siblings as any[]) ?? [])].sort((a, b) => {
        if ((a.position ?? 0) !== (b.position ?? 0)) return (a.position ?? 0) - (b.position ?? 0);
        return a.title.localeCompare(b.title, "pt-BR", { numeric: true, sensitivity: "base" });
      });

      return { 
        content, 
        module: parent as { id: string, title: string } | null,
        siblings: sortedSiblings, 
        attachments: (attachments ?? []) as any[], 
        progress,
        isExtra: type === 'extra',
        isMentorship: type === 'mentorship',
        isMentorshipIndividual: type === 'mentorship_individual',
        isConsultancy: type === 'consultancy',
        type
      };
    },
  });
}

export const Route = createFileRoute("/_authenticated/conteudo/$id")({
  ssr: false,
  loader: ({ context, params }) => {
    const c = context as { queryClient: import("@tanstack/react-query").QueryClient; userId: string };
    c.queryClient.ensureQueryData(contentQuery(params.id, c.userId));
  },
  component: ContentPage,
  notFoundComponent: () => (
    <div className="min-h-screen bg-background grid place-items-center px-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Acesso Restrito ou Não Encontrado</h2>
        <p className="text-muted-foreground">Você não possui permissão para acessar este conteúdo ou ele não existe.</p>
        <Link to="/inicio" className="btn-primary mt-6 inline-flex">Voltar ao Início</Link>
      </div>
    </div>
  ),
  errorComponent: () => (
    <div className="min-h-screen bg-background grid place-items-center px-4">
      <p className="text-destructive">Erro ao carregar conteúdo.</p>
    </div>
  ),
  head: () => ({ meta: [{ title: "Conteúdo" }] }),
});

function ContentPage() {
  const { id } = Route.useParams();
  const ctx = AuthRoute.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(contentQuery(id, ctx.userId));
  const { content: c, module: mod, siblings, attachments, progress, isExtra, isMentorship, isMentorshipIndividual, isConsultancy, type } = data;

  const idx = siblings.findIndex((s) => s.id === c.id);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;

  const video = isVideoType(c.content_type as any);
  const movieEmbed = videoEmbedUrl(c.movie_url);
  const moviePoster = videoThumbnailUrl(c.movie_url);
  const progressMap = new Map(progress.map((p) => [p.content_id, p]));
  const current = progressMap.get(c.id);
  const [completed, setCompleted] = useState(current?.status === "completed");
  const [resolvedMoviePoster, setResolvedMoviePoster] = useState<string | null>(null);

  useEffect(() => {
    if (moviePoster) {
      const urls = [moviePoster];
      resolveStorageUrls(urls).then(mapping => {
        if (mapping[moviePoster]) {
          setResolvedMoviePoster(mapping[moviePoster]);
        }
      });
    }
  }, [moviePoster]);

  // Auto-mark as in_progress on view (unless already completed)
  useEffect(() => {
    setCompleted(current?.status === "completed");
    if (current?.status === "completed") return;
    const markAsInProgress = async () => {
      try {
        if (type === 'extra') {
          await upsertExtraSessionProgress({ userId: ctx.userId, contentId: c.id, sessionId: (c as any).session_id, status: "in_progress" });
        } else if (type === 'mentorship') {
          await upsertMentorshipProgress({ userId: ctx.userId, contentId: c.id, groupId: (c as any).group_id, status: "in_progress" });
        } else if (type === 'mentorship_individual') {
          await (supabase as any).from("mentorship_individual_progress").upsert({ 
            member_id: ctx.userId, 
            content_id: c.id, 
            group_id: (c as any).group_id, 
            status: "in_progress", 
            last_watched_at: new Date().toISOString() 
          }, { onConflict: "member_id,content_id" });
        } else if (type === 'consultancy') {
          await upsertConsultancyProgress({ userId: ctx.userId, contentId: c.id, groupId: (c as any).group_id, status: "in_progress" });
        } else {
          await upsertProgress({ userId: ctx.userId, contentId: c.id, moduleId: (c as any).module_id, status: "in_progress" });
        }
      } catch (e) {
        console.error("Error updating progress:", e);
      }
    };
    
    markAsInProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id]);

  async function toggleCompleted() {
    const newStatus = completed ? "in_progress" : "completed";
    setCompleted(!completed);
    try {
      if (type === 'extra') {
        await upsertExtraSessionProgress({ userId: ctx.userId, contentId: c.id, sessionId: (c as any).session_id, status: newStatus });
      } else if (type === 'mentorship') {
        await upsertMentorshipProgress({ userId: ctx.userId, contentId: c.id, groupId: (c as any).group_id, status: newStatus });
      } else if (type === 'mentorship_individual') {
        await (supabase as any).from("mentorship_individual_progress").upsert({ 
          member_id: ctx.userId, 
          content_id: c.id, 
          group_id: (c as any).group_id, 
          status: newStatus,
          last_watched_at: new Date().toISOString()
        }, { onConflict: "member_id,content_id" });
      } else if (type === 'consultancy') {
        await upsertConsultancyProgress({ userId: ctx.userId, contentId: c.id, groupId: (c as any).group_id, status: newStatus });
      } else {
        await upsertProgress({ userId: ctx.userId, contentId: c.id, moduleId: (c as any).module_id, status: newStatus });
      }
      qc.invalidateQueries({ queryKey: ["member"] });
      if (newStatus === "completed") {
        toast.success("Aula concluída!", {
          description: next ? "Vá para a próxima quando quiser." : "Você concluiu este módulo.",
        });
      }
    } catch (err) {
      setCompleted(completed);
      toast.error("Não foi possível atualizar o progresso.");
    }
  }

  async function completeAndAdvance() {
    if (!next) return toggleCompleted();
    try {
      if (type === 'extra') {
        await upsertExtraSessionProgress({ userId: ctx.userId, contentId: c.id, sessionId: (c as any).session_id, status: "completed" });
      } else if (type === 'mentorship') {
        await upsertMentorshipProgress({ userId: ctx.userId, contentId: c.id, groupId: (c as any).group_id, status: "completed" });
      } else if (type === 'mentorship_individual') {
        await (supabase as any).from("mentorship_individual_progress").upsert({ 
          member_id: ctx.userId, 
          content_id: c.id, 
          group_id: (c as any).group_id, 
          status: "completed",
          last_watched_at: new Date().toISOString()
        }, { onConflict: "member_id,content_id" });
      } else if (type === 'consultancy') {
        await upsertConsultancyProgress({ userId: ctx.userId, contentId: c.id, groupId: (c as any).group_id, status: "completed" });
      } else {
        await upsertProgress({ userId: ctx.userId, contentId: c.id, moduleId: (c as any).module_id, status: "completed" });
      }
      qc.invalidateQueries({ queryKey: ["member"] });
      navigate({ 
        to: "/conteudo/$id", 
        params: { id: next.id },
        search: { type: type }
      });
    } catch {
      toast.error("Não foi possível avançar.");
    }
  }

  return (
    <AppShell
      breadcrumbs={[
        { label: "Início", to: "/inicio" },
        ...(type === 'extra' 
          ? [{ label: "Sessão Especial", to: "/sessao-extra" }]
          : type === 'mentorship'
            ? [{ label: "Mentoria em Grupo", to: "/mentoria-grupo" }]
            : type === 'mentorship_individual'
              ? [{ label: "Mentoria Individual", to: "/mentoria-individual" }]
            : type === 'consultancy'
              ? [{ label: "Consultoria", to: "/consultoria" }]
              : mod 
                ? [{ label: mod.title, to: `/modulo/${mod.id}` }] 
                : []
        ),
        { label: c.title },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <details className="lg:hidden surface-card group open:pb-2" open={false}>
          <summary className="flex items-center justify-between gap-2 p-4 cursor-pointer list-none">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {type === 'extra' ? "Aulas da sessão" : (type === 'mentorship' || type === 'mentorship_individual') ? "Aulas da mentoria" : type === 'consultancy' ? "Aulas da consultoria" : "Aulas do módulo"}
            </span>
            <span className="text-xs text-muted-foreground">
              {siblings.filter((s) => progressMap.get(s.id)?.status === "completed").length}/{siblings.length}
              <ChevronRight size={14} className="inline ml-2 transition-transform group-open:rotate-90" />
            </span>
          </summary>
          <ul className="px-3 pb-2 space-y-1 max-h-72 overflow-y-auto">
            {siblings.map((s, i) => {
              const isCurrent = s.id === c.id;
              const done = progressMap.get(s.id)?.status === "completed";
              return (
                <li key={s.id}>
                  <Link
                    to="/conteudo/$id"
                    params={{ id: s.id }}
                    search={{ type: type }}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition min-h-11 ${
                      isCurrent
                        ? "bg-primary/20 text-foreground border border-primary/30"
                        : "text-muted-foreground hover:bg-surface-3 hover:text-foreground border border-transparent"
                    }`}
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${done ? "bg-primary/25 text-primary" : "bg-surface-3 text-muted-foreground"}`}>
                      {done ? <CheckCircle2 size={12} /> : <span className="text-[10px] font-mono">{i + 1}</span>}
                    </span>
                    <span className="truncate">{s.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>

        <div className="space-y-5 min-w-0">
          {c.preview_url ? (
            <div
              className="relative w-full overflow-hidden rounded-2xl border border-border bg-black shadow-2xl"
              style={{ aspectRatio: video ? "16/9" : "4/3" }}
            >
              <iframe
                src={c.preview_url}
                title={c.title}
                allow="autoplay; fullscreen"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
          ) : (
            <div className="surface-card p-12 text-center border-dashed border-2 border-border/50">
              <div className="mx-auto w-16 h-16 rounded-full bg-surface-3 grid place-items-center mb-4">
                <Paperclip size={32} className="text-muted-foreground opacity-40" />
              </div>
              <h3 className="text-lg font-bold mb-2">Conteúdo Disponível</h3>
              <p className="text-sm text-muted-foreground">Esta aula possui materiais complementares e descritivos abaixo.</p>
            </div>
          )}

          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-primary font-semibold">
              {contentTypeLabel(c.content_type)}
              {c.duration_text ? ` · ${c.duration_text}` : ""}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold">{c.title}</h1>
            {c.description && (
              <p className="mt-3 text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {c.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleCompleted}
              className={`inline-flex items-center gap-2 rounded-xl px-4 h-10 text-sm font-semibold transition ${
                completed
                  ? "bg-primary text-[var(--color-background)] hover:brightness-110"
                  : "border border-primary/40 text-primary hover:bg-primary/10"
              }`}
            >
              {completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
              {completed ? "Aula concluída" : "Marcar como concluída"}
            </button>

            {next && !completed && (
              <button onClick={completeAndAdvance} className="btn-primary h-10 px-4 text-sm">
                Concluir e avançar <ChevronRight size={14} />
              </button>
            )}

            <a
              href={c.drive_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary h-10 px-4 text-sm"
            >
              <ExternalLink size={14} /> Abrir no Drive
            </a>
            {c.allow_download && (
              <a
                href={c.download_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary h-10 px-4 text-sm"
              >
                <Download size={14} /> Baixar
              </a>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Se a visualização não carregar, use os botões acima para abrir ou baixar o arquivo.
          </p>

          {movieEmbed && (
            <details className="surface-card group overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center gap-4 p-3 sm:p-4">
                <span className="relative block w-32 sm:w-44 shrink-0 overflow-hidden rounded-xl border border-border bg-black" style={{ aspectRatio: "16/9" }}>
                  {(resolvedMoviePoster || moviePoster) ? (
                    <img
                      src={resolvedMoviePoster || moviePoster!}
                      alt={c.movie_title || "Filme complementar"}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
                    />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center bg-surface-3 text-muted-foreground">
                      <Film size={20} />
                    </span>
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-black/25">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-[var(--color-background)] shadow-lg transition group-hover:scale-105">
                      <Play size={15} className="translate-x-[1px] fill-current" />
                    </span>
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                    <Film size={12} /> Filme complementar
                  </span>
                  <span className="mt-1 block truncate text-sm sm:text-base font-semibold">
                    {c.movie_title || "Filme complementar"}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Toque para assistir
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
                />
              </summary>
              <div className="space-y-3 border-t border-border p-4">
                {c.movie_note && (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{c.movie_note}</p>
                )}
                <div
                  className="relative w-full overflow-hidden rounded-xl border border-border bg-black"
                  style={{ aspectRatio: "16/9" }}
                >
                  <iframe
                    src={movieEmbed}
                    title={c.movie_title ?? "Filme complementar"}
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                    className="absolute inset-0 h-full w-full"
                  />
                </div>
                <a
                  href={c.movie_url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary h-8 px-3 text-xs"
                >
                  <ExternalLink size={12} /> Abrir link
                </a>
              </div>
            </details>
          )}

          {attachments.length > 0 && (
            <section className="surface-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Paperclip size={16} className="text-primary" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Materiais da aula
                </h2>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {attachments.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center gap-3 rounded-xl border border-border bg-surface-2 p-3"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary shrink-0">
                      <FileText size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{a.title}</p>
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{a.kind}</p>
                    </div>
                    <a
                      href={a.drive_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary h-8 px-2 text-xs"
                      title="Abrir no Drive"
                    >
                      <ExternalLink size={12} />
                    </a>
                    {a.allow_download && (
                      <a
                        href={a.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary h-8 px-2 text-xs"
                        title="Baixar"
                      >
                        <Download size={12} />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="flex items-center justify-between border-t border-border pt-4">
            {prev ? (
              <Link 
                to="/conteudo/$id" 
                params={{ id: prev.id }} 
                search={{ type }}
                className="btn-secondary h-10 px-4 text-sm"
              >
                <ChevronLeft size={14} /> Anterior
              </Link>
            ) : <span />}
            {next ? (
              <Link 
                to="/conteudo/$id" 
                params={{ id: next.id }} 
                search={{ type }}
                className="btn-secondary h-10 px-4 text-sm"
              >
                Próxima <ChevronRight size={14} />
              </Link>
            ) : <span />}
          </div>
        </div>

        <aside className="hidden lg:block surface-card p-4 h-fit lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {isExtra ? "Nesta sessão" : (isMentorship || isMentorshipIndividual) ? "Nesta mentoria" : isConsultancy ? "Nesta consultoria" : "Neste módulo"}
            </h2>
            <span className="text-xs text-muted-foreground">
              {siblings.filter((s) => progressMap.get(s.id)?.status === "completed").length}/{siblings.length}
            </span>
          </div>
          <ul className="mt-3 space-y-1 max-h-[520px] overflow-y-auto">
            {siblings.map((s, i) => {
              const isCurrent = s.id === c.id;
              const done = progressMap.get(s.id)?.status === "completed";
              return (
                <li key={s.id}>
                  <Link
                    to="/conteudo/$id"
                    params={{ id: s.id }}
                    search={{ type }}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                      isCurrent
                        ? "bg-primary/20 text-foreground border border-primary/30"
                        : "text-muted-foreground hover:bg-surface-3 hover:text-foreground border border-transparent"
                    }`}
                  >
                    <span
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                        done ? "bg-primary/25 text-primary" : "bg-surface-3 text-muted-foreground"
                      }`}
                    >
                      {done ? <CheckCircle2 size={12} /> : <span className="text-[10px] font-mono">{i + 1}</span>}
                    </span>
                    <span className="truncate">{s.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </AppShell>
  );
}