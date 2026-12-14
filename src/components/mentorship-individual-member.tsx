import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState, useMemo, useEffect } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { resolveStorageUrls } from "@/lib/storage-url";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { toDisplayImageUrl } from "@/lib/drive";
import { computeModuleProgress } from "@/lib/progress";
import { 
  BookOpen, 
  PlayCircle, 
  ChevronDown,
  User,
  CheckCircle2
} from "lucide-react";
import { LessonRow } from "@/components/admin/lesson-row";
import { type ContentType } from "@/lib/content-types";
import { MemberSectionHeader, MemberStatusFilters } from "@/components/admin/member-visual-components";
import { useAreaTexts } from "@/hooks/use-navigation-labels";

function mentorshipIndividualQuery(userId: string) {
  return queryOptions({
    queryKey: ["mentorship-individual-member", userId],
    queryFn: async () => {
      // 1. Fetch groups (RLS handles access via mentorship_individual_access)
      const { data: groups, error: e1 } = await supabase
        .from("mentorship_individual_groups")
        .select("*")
        .eq("status", "published")
        .order("position", { ascending: true });
      
      if (e1) throw new Error(e1.message);
      
      const groupIds = groups?.map(g => g.id) || [];
      
      // 2. Fetch contents and progress
      const [{ data: contents, error: e2 }, { data: progress, error: e3 }] = await Promise.all([
        supabase
          .from("mentorship_individual_contents")
          .select("*")
          .in("group_id", groupIds)
          .eq("status", "published")
          .order("position", { ascending: true }),
        supabase
          .from("mentorship_individual_progress")
          .select("*")
          .eq("member_id", userId),
      ]);
      
      if (e2) throw new Error(e2.message);
      if (e3) throw new Error(e3.message);

      const groupsWithStats = (groups ?? []).map(g => {
        const groupContents = (contents ?? []).filter(c => c.group_id === g.id);
        
        // Manual computation for individual progress structure
        const completed = groupContents.filter(i => (progress ?? []).some(p => p.content_id === i.id && p.status === "completed")).length;
        const total = groupContents.length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        const stats = { completed, total, percent };

        const state = stats.total === 0
          ? "not_started"
          : stats.completed === stats.total
            ? "completed"
            : stats.completed > 0
              ? "in_progress"
              : "not_started";

        return {
          ...g,
          contents: groupContents,
          stats,
          state
        };
      });
      
      return { groups: groupsWithStats, progress: progress ?? [] };
    },
  });
}

type Filter = "all" | "in_progress" | "completed" | "not_started";

export function MentorshipIndividualMember({ userId }: { userId: string }) {
  const search = useSearch({ strict: false }) as any;
  const { data } = useSuspenseQuery(mentorshipIndividualQuery(userId));
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"grid" | "list">(search?.view === "list" ? "list" : "grid");
  const [openId, setOpenId] = useState<string | null>(null);
  const [resolvedCovers, setResolvedCovers] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      const urls = data.groups.map(g => g.cover_image_url || "").filter(Boolean);
      if (urls.length === 0) {
        setResolvedCovers({});
        return;
      }
      const mapping = await resolveStorageUrls(urls);
      if (cancelled) return;
      const coverMapping: Record<string, string> = {};
      data.groups.forEach(g => {
        if (g.cover_image_url && mapping[g.cover_image_url]) {
          coverMapping[g.id] = mapping[g.cover_image_url];
        }
      });
      setResolvedCovers(coverMapping);
    }
    resolveUrls();
    return () => { cancelled = true; };
  }, [data.groups]);

  const progressMap = useMemo(
    () => new Map(data.progress.map((p: any) => [p.content_id, p])),
    [data.progress],
  );

  const filtered = useMemo(() => {
    return data.groups.filter((g) => {
      if (filter !== "all" && g.state !== filter) return false;
      if (!q) return true;
      if (g.title.toLowerCase().includes(q.toLowerCase())) return true;
      return g.contents.some((c) => c.title.toLowerCase().includes(q.toLowerCase()));
    });
  }, [data.groups, q, filter]);

  const overall = useMemo(() => {
    let total = 0;
    let completed = 0;
    data.groups.forEach(g => {
      total += g.stats.total;
      completed += g.stats.completed;
    });
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent };
  }, [data.groups]);

  const counts = useMemo(() => {
    const c = { all: 0, in_progress: 0, completed: 0, not_started: 0 };
    data.groups.forEach(g => {
      c.all += 1;
      if (g.state === "in_progress") c.in_progress += 1;
      else if (g.state === "completed") c.completed += 1;
      else c.not_started += 1;
    });
    return c;
  }, [data.groups]);

  const navLabels = useAreaTexts();
  const title = navLabels.nav_mentoria_individual_label;

  return (
    <AppShell breadcrumbs={[{ label: "Início", to: "/inicio" }, { label: title }]}>
      <div className="w-full space-y-6 overflow-x-hidden">
        <MemberSectionHeader
          title={title}
          subtitle={navLabels.nav_mentoria_individual_subtitle}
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
          searchPlaceholder="Buscar mentoria..."
        />

        {filtered.length === 0 ? (
          <div className="surface-card p-12 text-center text-muted-foreground border-dashed">
            <div className="mx-auto w-12 h-12 rounded-full bg-surface-3 grid place-items-center mb-4">
              <User size={24} className="opacity-40" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">Sem mentorias</h2>
            <p>Nenhuma mentoria individual encontrada.</p>
          </div>
        ) : (
          <div className={view === "grid" ? "grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col gap-4"}>
            {filtered.map((g) => {
              const isOpen = openId === g.id;
              const cover = resolvedCovers[g.id] || toDisplayImageUrl(g.cover_image_url);
              const next = g.contents.find((c) => progressMap.get(c.id)?.status !== "completed") || g.contents[0];

              return (
                <div key={g.id} className={`surface-card overflow-hidden flex flex-col group transition-all duration-300 ${
                  view === "grid" ? "max-w-[280px] mx-auto w-full h-fit" : "xl:flex-row xl:max-w-none xl:h-fit"
                }`}>
                  <Link
                    to="/mentoria-individual/$id"
                    params={{ id: g.id }}
                    search={{ view }}
                    className={`relative shrink-0 overflow-hidden bg-surface-3 group ${
                      view === "grid" ? "w-full" : "w-full xl:w-72 aspect-[9/13] xl:aspect-auto h-auto xl:h-full"
                    }`}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt=""
                        className="w-full h-auto block transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid aspect-[9/13] w-full place-items-center text-muted-foreground opacity-20">
                        <BookOpen size={48} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
                    
                    <div className="absolute left-3 top-3">
                      <StateBadge state={g.state as Filter} />
                    </div>
                  </Link>

                  <div className={`flex flex-col flex-1 p-3 pt-4 ${view === "list" ? "justify-center" : ""}`}>
                    <h3 className={`line-clamp-2 text-[13px] font-bold text-foreground leading-tight group-hover:gold-text transition-colors ${view === "list" ? "text-lg xl:text-xl" : ""}`}>
                      {g.title}
                    </h3>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                        <span>{g.stats.completed}/{g.stats.total} aulas</span>
                        <span className="gold-text">{g.stats.percent}%</span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${g.stats.percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 w-full">
                      {next ? (
                        <Link
                          to="/conteudo/$id"
                          params={{ id: next.id }}
                          search={{ type: "mentorship_individual" }}
                          className="btn-primary flex-1 justify-center text-xs h-10 font-bold"
                        >
                          <PlayCircle size={16} className="shrink-0" />
                          <span>{g.stats.completed === 0 ? "Começar" : g.stats.percent === 100 ? "Rever" : "Continuar"}</span>
                        </Link>
                      ) : (
                        <span className="flex-1 text-center text-xs text-muted-foreground">Sem aulas</span>
                      )}
                      <button
                        onClick={() => setOpenId(isOpen ? null : g.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors shrink-0 font-bold"
                      >
                        {isOpen ? "Ocultar" : "Aulas"}
                        <ChevronDown size={14} className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <ul className="border-t border-border p-2 bg-surface-2/30 w-full">
                      {g.contents.map((c, i) => (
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
                          search={{ type: "mentorship_individual" }}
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
