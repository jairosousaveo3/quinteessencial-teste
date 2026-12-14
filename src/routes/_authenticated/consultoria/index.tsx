import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState, useMemo, useEffect } from "react";
import { resolveStorageUrls } from "@/lib/storage-url";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { useAreaTexts } from "@/hooks/use-navigation-labels";
import { toDisplayImageUrl } from "@/lib/drive";
import { fetchConsultancyProgress, computeModuleProgress } from "@/lib/progress";
import { Route as AuthRoute } from "../route";
import { 
  LayoutGrid, 
  BookOpen, 
  PlayCircle, 
  ChevronDown,
} from "lucide-react";
import { LessonRow } from "@/components/admin/lesson-row";
import { MemberSectionHeader, MemberStatusFilters } from "@/components/admin/member-visual-components";

function query(userId: string) {
  return queryOptions({
    queryKey: ["member", "consultancy", userId],
    queryFn: async () => {
      const [{ data: modules, error: e1 }, { data: access, error: e3 }] = await Promise.all([
        supabase
          .from("consultancy_groups")
          .select("*")
          .eq("status", "published")
          .order("position", { ascending: true }),
        supabase
          .from("consultancy_access")
          .select("group_id")
          .eq("member_id", userId)
          .eq("granted", true)
      ]);
      
      if (e1) throw new Error(e1.message);
      if (e3) throw new Error(e3.message);
      
      const moduleIds = modules?.map((m: any) => m.id) || [];
      const accessIds = new Set(access?.map((a: any) => a.group_id) || []);
      
      const [{ data: contents, error: e2 }, progress] = await Promise.all([
        supabase
          .from("consultancy_contents")
          .select("*")
          .in("group_id", moduleIds)
          .eq("status", "published")
          .order("position", { ascending: true })
          .order("title", { ascending: true }),
        fetchConsultancyProgress(userId),
      ]);
      
      if (e2) throw new Error(e2.message);
      
      return { 
        contents: (contents ?? []) as any[], 
        modules: (modules ?? []) as any[], 
        progress,
        accessIds 
      };
    },
  });
}

export const Route = createFileRoute("/_authenticated/consultoria/")({
  ssr: false,
  loader: ({ context }) => {
    const c = context as {
      queryClient: import("@tanstack/react-query").QueryClient;
      userId: string;
    };
    c.queryClient.ensureQueryData(query(c.userId));
  },
  component: Consultoria,
  head: () => ({ meta: [{ title: "Consultoria" }] }),
});

function Consultoria() {
  const navLabels = useAreaTexts();
  const ctx = AuthRoute.useRouteContext();
  const search = useSearch({ strict: false }) as any;
  const { data } = useSuspenseQuery(query(ctx.userId));
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "in_progress" | "not_started" | "completed">("all");
  const [view, setView] = useState<"grid" | "list">(search?.view === "list" ? "list" : "grid");
  const [openId, setOpenId] = useState<string | null>(null);
  const [resolvedCovers, setResolvedCovers] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      const urls = data.modules.map(m => (m as any).cover_image_url || "").filter(Boolean);
      if (urls.length === 0) {
        setResolvedCovers({});
        return;
      }
      const mapping = await resolveStorageUrls(urls);
      if (cancelled) return;
      const coverMapping: Record<string, string> = {};
      data.modules.forEach(m => {
        if ((m as any).cover_image_url && mapping[(m as any).cover_image_url]) {
          coverMapping[m.id] = mapping[(m as any).cover_image_url];
        }
      });
      setResolvedCovers(coverMapping);
    }
    resolveUrls();
    return () => { cancelled = true; };
  }, [data.modules]);

  const progressMap = useMemo(
    () => new Map(data.progress.map((p) => [p.content_id, p])),
    [data.progress],
  );

  const groups = useMemo(() => {
    const q0 = q.trim().toLowerCase();
    const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });
    
    return data.modules
      .map((m) => {
        const items = data.contents
          .filter((c) => c.group_id === m.id)
          .sort(
            (a, b) =>
              (a.position ?? 0) - (b.position ?? 0) || collator.compare(a.title, b.title),
          );
        const stats = computeModuleProgress(items.map((i) => i.id), data.progress);
        
        let state: "not_started" | "in_progress" | "completed" = "not_started";
        if (stats.percent === 100) state = "completed";
        else if (stats.percent > 0) state = "in_progress";

        return { 
          module: m, 
          items, 
          stats,
          state,
          nextLessonId: items.find(i => {
            const p = progressMap.get(i.id);
            return !p || p.status !== 'completed';
          })?.id || (items.length > 0 ? items[0].id : null)
        };
      })
      .filter((g) => {
        if (filter !== "all" && g.state !== filter) return false;
        if (!q0) return true;
        if (g.module.title.toLowerCase().includes(q0)) return true;
        return g.items.some((c) => c.title.toLowerCase().includes(q0));
      });
  }, [data, q, filter, progressMap]);

  const counts = useMemo(() => {
    const res = { all: 0, in_progress: 0, completed: 0, not_started: 0 };
    data.modules.forEach(m => {
      const items = data.contents.filter(c => c.group_id === m.id);
      const stats = computeModuleProgress(items.map(i => i.id), data.progress);
      res.all++;
      if (stats.percent === 100) res.completed++;
      else if (stats.percent > 0) res.in_progress++;
      else res.not_started++;
    });
    return res;
  }, [data]);

  const totalProgress = useMemo(() => {
    const allContentIds = data.contents.map(c => c.id);
    return computeModuleProgress(allContentIds, data.progress);
  }, [data]);

  return (
    <AppShell breadcrumbs={[{ label: navLabels.nav_inicio_label, to: "/inicio" }, { label: navLabels.nav_consultoria_label }]}>
      <div className="w-full space-y-6 overflow-x-hidden">
        <MemberSectionHeader
          title={navLabels.nav_consultoria_label}
          subtitle={navLabels.nav_consultoria_subtitle}
          percent={totalProgress.percent}
          completed={totalProgress.completed}
          total={totalProgress.total}
        />

        <MemberStatusFilters
          filter={filter}
          setFilter={setFilter}
          counts={counts}
          q={q}
          setQ={setQ}
          view={view}
          setView={setView}
        />

        {groups.length === 0 ? (
          <div className="surface-card p-12 text-center text-muted-foreground border-dashed">
            <h2 className="text-xl font-bold text-foreground mb-2">{navLabels.nav_consultoria_label}</h2>
            <p>Nenhuma consultoria encontrada. Em breve novos conteúdos aqui.</p>
          </div>
        ) : (
          <div className={view === "grid" ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col gap-4"}>
            {groups.map(({ module: m, items, stats, state, nextLessonId }) => {
              const cover = resolvedCovers[m.id] || toDisplayImageUrl(m.cover_image_url);
              const isOpen = openId === m.id;
              
              return (
                <div key={m.id} className={`surface-card overflow-hidden flex group transition-all duration-300 ${
                  view === "grid" ? "flex-col max-w-[280px] mx-auto w-full" : "flex-col xl:flex-row xl:h-auto"
                }`}>
                  <Link
                    to="/consultoria/$id"
                    params={{ id: m.id }}
                    className={`relative overflow-hidden bg-surface-3 shrink-0 ${
                      view === "grid" ? "aspect-[9/13] w-full" : "w-full xl:w-72 aspect-[9/13] xl:aspect-auto"
                    }`}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground opacity-20">
                        <BookOpen size={48} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
                  </Link>

                  <div className="p-3 pt-4 flex-1 flex flex-col min-w-0">
                    <h3 className="text-[13px] font-bold text-foreground line-clamp-2 leading-tight group-hover:gold-text transition-colors break-words">
                      {m.title}
                    </h3>
                    
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                        <span>{stats.completed}/{stats.total} aulas</span>
                        <span className="gold-text">{stats.percent}%</span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${stats.percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <Link
                        to="/conteudo/$id"
                        params={{ id: nextLessonId || '' }}
                        search={{ type: 'consultancy' }}
                        disabled={!nextLessonId}
                        className="btn-primary flex-1 justify-center text-[11px] h-10 font-bold uppercase tracking-wider"
                      >
                        <PlayCircle size={14} />
                        {state === "not_started" ? "COMEÇAR" : state === "completed" ? "REVISITAR" : "CONTINUAR"}
                      </Link>
                      
                      <button
                        onClick={() => setOpenId(isOpen ? null : m.id)}
                        className="inline-flex h-10 items-center gap-1 rounded-lg border border-border px-3 text-[11px] text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors shrink-0 font-bold uppercase tracking-wider"
                      >
                        {isOpen ? "Ocultar" : "Aulas"}
                        <ChevronDown
                          size={14}
                          className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>

                    {isOpen && items.length > 0 && (
                      <div className="mt-4 border-t border-border/50 pt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        <ul className="space-y-1">
                          {items.map((item, idx) => {
                            const p = progressMap.get(item.id);
                            return (
                              <LessonRow
                                key={item.id}
                                index={idx}
                                contentId={item.id}
                                title={item.title}
                                type={item.content_type}
                                duration={item.duration}
                                done={p?.status === "completed"}
                                started={p?.status === "in_progress"}
                                to="/conteudo/$id"
                                params={{ id: item.id }}
                                search={{ type: "consultancy" }}
                              />
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
