import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState, useMemo, useEffect } from "react";
import { resolveStorageUrls } from "@/lib/storage-url";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { useAreaTexts } from "@/hooks/use-navigation-labels";
import { type ContentType } from "@/lib/content-types";
import { fetchAllProgress, computeModuleProgress } from "@/lib/progress";
import { toDisplayImageUrl } from "@/lib/drive";
import { FALLBACK_MODULE_COVER, handleCoverError } from "@/lib/default-covers";
import { Route as AuthRoute } from "./route";
import {
  Search,
  ChevronDown,
  PlayCircle,
  CheckCircle2,
  BookOpen,
  LayoutGrid,
  List,
  Clock,
} from "lucide-react";
import { LessonRow } from "@/components/admin/lesson-row";

function query(userId: string) {
  return queryOptions({
    queryKey: ["member", "meus-conteudos", userId],
    queryFn: async () => {
      const [{ data: contents, error: e1 }, { data: modules, error: e2 }, { data: access, error: e3 }, progress] =
        await Promise.all([
          supabase
            .from("contents")
            .select("id, title, content_type, module_id, position, duration_text")
            .order("position", { ascending: true })
            .order("title", { ascending: true }),
          supabase
            .from("modules")
            .select("id, title, description, cover_image_url, position")
            .order("position", { ascending: true }),
          supabase
            .from("member_module_access")
            .select("module_id")
            .eq("member_id", userId)
            .eq("granted", true),
          fetchAllProgress(userId),
        ]);
      if (e1) throw new Error(e1.message);
      if (e2) throw new Error(e2.message);
      if (e3) throw new Error(e3.message);
      
      const accessIds = new Set(access?.map(a => a.module_id) || []);
      
      return { 
        contents: contents ?? [], 
        modules: modules ?? [], 
        progress,
        accessIds
      };
    },
  });
}

export const Route = createFileRoute("/_authenticated/meus-conteudos")({
  ssr: false,
  loader: ({ context }) => {
    const c = context as {
      queryClient: import("@tanstack/react-query").QueryClient;
      userId: string;
    };
    c.queryClient.ensureQueryData(query(c.userId));
  },
  component: MyContents,
  head: () => ({ meta: [{ title: "Meus conteúdos" }] }),
});

type Filter = "all" | "in_progress" | "completed" | "not_started";

function MyContents() {
  const navLabels = useAreaTexts();
  const ctx = AuthRoute.useRouteContext();
  const { data } = useSuspenseQuery(query(ctx.userId));
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [resolvedCovers, setResolvedCovers] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      const urls = data.modules.map(m => m.cover_image_url || "").filter(Boolean);
      if (urls.length === 0) {
        setResolvedCovers({});
        return;
      }
      const mapping = await resolveStorageUrls(urls);
      if (cancelled) return;
      const coverMapping: Record<string, string> = {};
      data.modules.forEach(m => {
        if (m.cover_image_url && mapping[m.cover_image_url]) {
          coverMapping[m.id] = mapping[m.cover_image_url];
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
      .filter((m) => {
        const isExtra = m.title.toLowerCase().includes("sessão extraordinária") || 
                        m.title.toLowerCase().includes("consultoria") || 
                        m.title.toLowerCase().includes("mentoria em grupo") || 
                        m.title.toLowerCase().includes("mentoria individual") || 
                        m.title.toLowerCase().includes("evento");
        if (isExtra) return false;
        
        return data.accessIds.has(m.id) || ctx.isAdmin;
      })
      .map((m) => {
        const items = data.contents
          .filter((c) => c.module_id === m.id)
          .sort(
            (a, b) =>
              (a.position ?? 0) - (b.position ?? 0) || collator.compare(a.title, b.title),
          );
        const stats = computeModuleProgress(items.map((i) => i.id), data.progress);
        const state: Filter =
          stats.total === 0
            ? "not_started"
            : stats.completed === stats.total
              ? "completed"
              : stats.completed > 0
                ? "in_progress"
                : "not_started";
        return { module: m, items, stats, state };
      })
      .filter((g) => {
        if (filter !== "all" && g.state !== filter) return false;
        if (!q0) return true;
        if (g.module.title.toLowerCase().includes(q0)) return true;
        return g.items.some((c) => c.title.toLowerCase().includes(q0));
      });
  }, [data, q, filter, ctx.isAdmin]);

  const overall = useMemo(() => {
    const total = data.contents.length;
    const completed = data.progress.filter((p) => p.status === "completed").length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent };
  }, [data]);

  const counts = useMemo(() => {
    const c = { all: 0, in_progress: 0, completed: 0, not_started: 0 };
    for (const m of data.modules) {
      const items = data.contents.filter((x) => x.module_id === m.id);
      if (items.length === 0) continue;
      const stats = computeModuleProgress(items.map((i) => i.id), data.progress);
      c.all += 1;
      if (stats.completed === 0) c.not_started += 1;
      else if (stats.completed === stats.total) c.completed += 1;
      else c.in_progress += 1;
    }
    return c;
  }, [data]);

  return (
    <AppShell breadcrumbs={[{ label: navLabels.nav_inicio_label, to: "/inicio" }, { label: navLabels.nav_modulo_principal_label }]}>
      <div className="w-full space-y-6 overflow-x-hidden">
        {/* Header + overall progress */}
        <div className="surface-card p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-extrabold break-words">{navLabels.nav_modulo_principal_label}</h1>
              <p className="mt-1 text-sm text-muted-foreground line-clamp-2 sm:line-clamp-none">
                {navLabels.nav_modulo_principal_subtitle}
              </p>
            </div>
            <div className="sm:min-w-[260px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                  Progresso geral
                </span>
                <span className="text-sm font-semibold gold-text">{overall.percent}%</span>
              </div>
              <div className="progress-track mt-2">
                <div className="progress-fill" style={{ width: `${overall.percent}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {overall.completed} de {overall.total} aulas concluídas
              </p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
              Todos <span className="opacity-60">({counts.all})</span>
            </FilterChip>
            <FilterChip
              active={filter === "in_progress"}
              onClick={() => setFilter("in_progress")}
            >
              Em andamento <span className="opacity-60">({counts.in_progress})</span>
            </FilterChip>
            <FilterChip
              active={filter === "not_started"}
              onClick={() => setFilter("not_started")}
            >
              Não iniciados <span className="opacity-60">({counts.not_started})</span>
            </FilterChip>
            <FilterChip
              active={filter === "completed"}
              onClick={() => setFilter("completed")}
            >
              Concluídos <span className="opacity-60">({counts.completed})</span>
            </FilterChip>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto flex-1 xl:flex-none">
            <div className="relative flex-1 min-w-0 xl:w-72">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar..."
                className="input-field pl-9 h-11 w-full"
              />
            </div>
            <div className="flex items-center rounded-lg border border-border p-0.5 bg-surface-2 shrink-0">
              <button
                onClick={() => setView("grid")}
                className={`grid h-10 w-10 place-items-center rounded-md transition-all ${
                  view === "grid"
                    ? "bg-primary text-[var(--color-background)] shadow-lg shadow-primary/20"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label="Visualização em grade"
                title="Grade"
              >
                <LayoutGrid size={18} />
              </button>
              <button
                onClick={() => setView("list")}
                className={`grid h-10 w-10 place-items-center rounded-md transition-all ${
                  view === "list"
                    ? "bg-primary text-[var(--color-background)] shadow-lg shadow-primary/20"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label="Visualização em lista"
                title="Lista"
              >
                <List size={18} />
              </button>
            </div>
          </div>
        </div>

        {groups.length === 0 && (
          <div className="surface-card p-10 text-center text-muted-foreground">
            {data.contents.length === 0
              ? "Nenhum conteúdo disponível ainda."
              : "Nada encontrado. Tente ajustar a busca ou os filtros."}
          </div>
        )}

        {/* Grid view: module cards */}
        {view === "grid" && groups.length > 0 && (
          <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {groups.map(({ module: m, items, stats, state }) => {
              const nextIndex = items.findIndex((c) => {
                const p = progressMap.get(c.id);
                return !p || p.status !== "completed";
              });
              const next = nextIndex >= 0 ? items[nextIndex] : items[0];
              const isOpen = openId === m.id;
              const cover = resolvedCovers[m.id] || toDisplayImageUrl(m.cover_image_url) || FALLBACK_MODULE_COVER;
              return (
                <div key={m.id} className="surface-card overflow-hidden flex flex-col max-w-[280px] mx-auto w-full group">
                  <Link
                    to="/modulo/$id"
                    params={{ id: m.id }}
                    className="relative w-full overflow-hidden bg-surface-3 group cursor-pointer"
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt=""
                        onError={handleCoverError}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto block transition-all duration-500 group-hover:scale-105 group-hover:opacity-95"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground">
                        <BookOpen size={36} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
                    <div className="absolute left-3 top-3">
                      <StateBadge state={state} />
                    </div>
                  </Link>
                  <div className="flex flex-col flex-1 p-3 pt-4">
                    <h3 className="line-clamp-2 text-[13px] font-bold text-foreground leading-tight group-hover:gold-text transition-colors">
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
                  </div>
                  <div className="flex items-center gap-2 p-3 pt-2">
                    {next ? (
                      <Link
                        to="/conteudo/$id"
                        params={{ id: next.id }}
                        className="btn-primary flex-1 justify-center text-xs h-10 font-bold"
                      >
                        <PlayCircle size={16} />
                        {stats.completed === 0
                          ? "Começar"
                          : stats.percent === 100
                            ? "Revisitar"
                            : "Continuar"}
                      </Link>
                    ) : (
                      <span className="flex-1 text-center text-xs text-muted-foreground">
                        Sem aulas ainda
                      </span>
                    )}
                    <button
                      onClick={() => setOpenId(isOpen ? null : m.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors shrink-0 font-bold"
                      aria-expanded={isOpen}
                    >
                      {isOpen ? "Ocultar" : "Aulas"}
                      <ChevronDown
                        size={14}
                        className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>
                  {isOpen && (
                    <ul className="border-t border-border p-2 bg-surface-2/30">
                      {items.map((c, i) => (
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
                        />
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* List view */}
        {view === "list" && groups.length > 0 && (
          <div className="flex flex-col gap-4">
            {groups.map(({ module: m, items, stats, state }) => {
              const isOpen = openId === m.id;
              const next = items.find((c) => {
                const p = progressMap.get(c.id);
                return !p || p.status !== "completed";
              });
              const cover = resolvedCovers[m.id] || toDisplayImageUrl(m.cover_image_url) || FALLBACK_MODULE_COVER;
              return (
                <div key={m.id} className="surface-card overflow-hidden flex flex-col group hover:border-primary/30 transition-all duration-300">
                  <div className="flex flex-col xl:flex-row xl:h-48">
                    <Link 
                      to="/modulo/$id"
                      params={{ id: m.id }}
                      className="relative w-full xl:w-72 shrink-0 aspect-[9/13] xl:aspect-auto h-auto xl:h-full overflow-hidden bg-surface-3 group cursor-pointer"
                    >
                      {cover ? (
                        <img
                          src={cover}
                          alt=""
                          onError={handleCoverError}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:opacity-95"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-muted-foreground opacity-20">
                          <BookOpen size={48} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
                      <div className="absolute top-3 left-3">
                        <StateBadge state={state} />
                      </div>
                    </Link>
                    
                    <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1 xl:line-clamp-2 break-words">{m.title}</h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                          <span>{stats.completed}/{stats.total} aulas</span>
                          <span>·</span>
                          <span className="text-primary">{stats.percent}%</span>
                        </div>
                        <p className="mt-3 text-sm text-muted-foreground line-clamp-2">
                          {m.description || "Acesse os conteúdos e materiais exclusivos da plataforma."}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4 md:border-0 md:pt-0">
                        {next ? (
                          <Link
                            to="/conteudo/$id"
                            params={{ id: next.id }}
                            className="btn-primary flex-1 justify-center text-xs h-10 font-bold"
                          >
                            <PlayCircle size={14} />
                            {stats.completed === 0 ? "COMEÇAR" : stats.percent === 100 ? "REVISITAR" : "CONTINUAR"}
                          </Link>
                        ) : (
                          <span className="flex-1 text-center text-xs text-muted-foreground">Sem aulas</span>
                        )}
                        <button
                          onClick={() => setOpenId(isOpen ? null : m.id)}
                          className="inline-flex h-10 items-center gap-1 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors shrink-0 font-bold"
                        >
                          {isOpen ? "Ocultar" : "Aulas"}
                          <ChevronDown size={14} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {isOpen && (
                    <ul className="border-t border-border p-2 bg-surface-2/30">
                      {items.map((c, i) => (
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

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors ${
        active
          ? "bg-primary/15 text-primary border border-primary/30"
          : "border border-border text-muted-foreground hover:text-foreground hover:bg-surface-3"
      }`}
    >
      {children}
    </button>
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
