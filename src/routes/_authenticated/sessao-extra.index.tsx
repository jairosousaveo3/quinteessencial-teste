import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { useAreaTexts } from "@/hooks/use-navigation-labels";
import { PlayCircle, CheckCircle2, BookOpen, ChevronDown } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { Route as AuthRoute } from "./route";
import { fetchExtraSessionProgress, computeModuleProgress } from "@/lib/progress";
import { resolveStorageUrls } from "@/lib/storage-url";
import { type ContentType } from "@/lib/content-types";
import { LessonRow } from "@/components/admin/lesson-row";
import { MemberSectionHeader, MemberStatusFilters } from "@/components/admin/member-visual-components";

function querySessions(userId: string) {
  return queryOptions({
    queryKey: ["member", "extra-sessions-list", userId],
    queryFn: async () => {
      const [{ data: sessions, error: eSess }, progress, { data: allContents, error: eCont }] = await Promise.all([
        supabase
          .from("extra_sessions")
          .select("*")
          .eq("status", "published")
          .order("position", { ascending: true }),
        fetchExtraSessionProgress(userId),
        supabase
          .from("extra_session_contents")
          .select("*")
          .eq("status", "published")
          .order("position", { ascending: true })
      ]);

      if (eSess) throw new Error(eSess.message);
      if (eCont) throw new Error(eCont.message);
      
      const filteredSessions = sessions ?? [];

      const sessionsWithStats = filteredSessions.map(session => {
        const sessionContents = (allContents ?? []).filter(c => c.session_id === session.id);
        const contentIds = sessionContents.map(c => c.id);
        const stats = computeModuleProgress(contentIds, progress);
        
        const state = stats.total === 0
          ? "not_started"
          : stats.completed === stats.total
            ? "completed"
            : stats.completed > 0
              ? "in_progress"
              : "not_started";

        return {
          ...session,
          stats,
          contents: sessionContents,
          state
        };
      });

      return {
        sessions: sessionsWithStats,
        progress
      };
    },
  });
}

export const Route = createFileRoute("/_authenticated/sessao-extra/")({
  ssr: false,
  loader: ({ context }) => {
    const c = context as { queryClient: import("@tanstack/react-query").QueryClient; userId: string };
    c.queryClient.ensureQueryData(querySessions(c.userId));
  },
  component: ExtraSessionsHome,
  head: () => ({ meta: [{ title: "Sessão Especial" }] }),
});

type Filter = "all" | "in_progress" | "completed" | "not_started";

function ExtraSessionsHome() {
  const navLabels = useAreaTexts();
  const ctx = AuthRoute.useRouteContext();
  const search = useSearch({ strict: false }) as any;
  const { data } = useSuspenseQuery(querySessions(ctx.userId));
  const { sessions, progress } = data;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"grid" | "list">(search?.view === "list" ? "list" : "grid");
  const [openId, setOpenId] = useState<string | null>(null);

  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.content_id, p])),
    [progress],
  );

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      const urlsToResolve = sessions.map(s => s.cover_image_url).filter(Boolean) as string[];
      if (urlsToResolve.length === 0) return;

      const mapping = await resolveStorageUrls(urlsToResolve);
      if (!cancelled) {
        setResolvedUrls(mapping);
      }
    }
    resolveUrls();
    return () => { cancelled = true; };
  }, [sessions]);

  const filtered = useMemo(() => {
    return sessions.filter(s => {
      if (filter !== "all" && s.state !== filter) return false;
      if (!q) return true;
      return s.title.toLowerCase().includes(q.toLowerCase());
    });
  }, [sessions, q, filter]);

  const overall = useMemo(() => {
    let total = 0;
    let completed = 0;
    sessions.forEach(s => {
      total += s.stats.total;
      completed += s.stats.completed;
    });
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent };
  }, [sessions]);

  const counts = useMemo(() => {
    const c = { all: 0, in_progress: 0, completed: 0, not_started: 0 };
    sessions.forEach(s => {
      c.all += 1;
      if (s.state === "in_progress") c.in_progress += 1;
      else if (s.state === "completed") c.completed += 1;
      else c.not_started += 1;
    });
    return c;
  }, [sessions]);

  return (
    <AppShell breadcrumbs={[{ label: navLabels.nav_inicio_label, to: "/inicio" }, { label: navLabels.nav_sessao_especial_label }]}>
      <div className="w-full space-y-6 overflow-x-hidden">
        <MemberSectionHeader
          title={navLabels.nav_sessao_especial_label}
          subtitle={navLabels.nav_sessao_especial_subtitle}
          percent={overall.percent}
          completed={overall.completed}
          total={overall.total}
        />

        <MemberStatusFilters
          filter={filter}
          setFilter={setFilter}
          counts={counts}
          q={q}
          setQ={setQ}
          view={view}
          setView={setView}
          searchPlaceholder="Buscar sessão..."
        />

        {filtered.length === 0 ? (
          <div className="surface-card p-12 text-center text-muted-foreground border-dashed">
            Nenhuma sessão encontrada.
          </div>
        ) : (
          <div className={view === "grid" ? "grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col gap-4"}>
            {filtered.map((session) => {
              const isOpen = openId === session.id;
              const next = session.contents.find((c) => progressMap.get(c.id)?.status !== "completed") || session.contents[0];
              const cover = resolvedUrls[session.cover_image_url || ""] || session.cover_image_url;

              return (
                <div key={session.id} className={`surface-card group overflow-hidden flex flex-col transition-all ${
                  view === "grid" ? "max-w-[280px] mx-auto w-full h-fit" : "xl:flex-row xl:max-w-none xl:h-fit"
                }`}>
                  <Link
                    to="/conteudo/$id"
                    params={{ id: next?.id || "" }}
                    search={{ type: "extra" }}
                    disabled={!next}
                    className={`relative shrink-0 overflow-hidden cursor-pointer bg-surface-3 ${
                      view === "grid" ? "w-full" : "w-full xl:w-72 h-full aspect-[9/13] xl:aspect-auto"
                    }`}
                  >
                    {cover ? (
                      <img 
                        src={cover} 
                        alt={session.title} 
                        className="w-full h-auto block transition-transform duration-500 group-hover:scale-105" 
                      />
                    ) : (
                      <div className="grid aspect-[9/13] w-full place-items-center text-muted-foreground opacity-20"><PlayCircle size={48} /></div>
                    )}
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
                    
                    <div className="absolute left-3 top-3">
                      <StateBadge state={session.state as Filter} />
                    </div>
                  </Link>
                  
                  <div className={`flex flex-col flex-1 p-3 pt-4 ${view === "grid" ? "" : "justify-center"}`}>
                    <h3 className={`text-[13px] font-bold line-clamp-2 leading-tight group-hover:gold-text transition-colors ${view === "list" ? "text-lg xl:text-xl" : ""}`}>{session.title}</h3>
                    
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider">
                        <span className="text-muted-foreground">{session.stats.completed}/{session.stats.total} aulas</span>
                        <span className="gold-text">{session.stats.percent}%</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${session.stats.percent}%` }} />
                      </div>
                    </div>
                    
                    <div className="mt-4 flex flex-wrap items-center gap-2 w-full">
                      {next ? (
                        <Link
                          to="/conteudo/$id"
                          params={{ id: next.id }}
                          search={{ type: "extra" }}
                          className="btn-primary h-10 flex-1 justify-center text-xs font-bold"
                        >
                          <PlayCircle size={16} className="shrink-0" />
                          <span>{session.stats.completed === 0 ? "Começar" : session.stats.percent === 100 ? "Rever" : "Continuar"}</span>
                        </Link>
                      ) : (
                        <span className="flex-1 text-center text-xs text-muted-foreground">Sem aulas</span>
                      )}
                      
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          setOpenId(isOpen ? null : session.id);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors shrink-0 font-bold"
                      >
                        {isOpen ? "Ocultar" : "Aulas"}
                        <ChevronDown
                          size={14}
                          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <ul className="border-t border-border p-2 bg-surface-2/30 w-full">
                      {session.contents.map((c, i) => (
                        <LessonRow
                          key={c.id}
                          index={i}
                          contentId={c.id}
                          title={c.title}
                          type={c.content_type as ContentType}
                          duration={c.duration_text}
                          done={progressMap.get(c.id)?.status === "completed"}
                          started={progressMap.get(c.id)?.status === "in_progress"}
                          to="/conteudo/$id"
                          params={{ id: c.id }}
                          search={{ type: "extra" }}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function StateBadge({ state }: { state: Filter }) {
  const map: Record<Filter, { label: string; cls: string; icon?: any }> = {
    all: { label: "", cls: "" },
    completed: { label: "Concluído", cls: "bg-primary text-black shadow-lg", icon: CheckCircle2 },
    in_progress: { label: "Em andamento", cls: "bg-blue-500 text-white shadow-lg", icon: Clock },
    not_started: { label: "Novo", cls: "bg-primary text-black shadow-lg", icon: PlayCircle },
  };
  const info = map[state];
  if (!info.label) return null;
  const Icon = info.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase shadow-lg ${info.cls}`}
    >
      {Icon && <Icon size={10} />}
      {info.label}
    </span>
  );
}

const Clock = (props: any) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
