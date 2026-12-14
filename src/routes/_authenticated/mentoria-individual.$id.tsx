import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { PlayCircle, Clock, CheckCircle2, Circle, ChevronRight, Search, LayoutGrid, List } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { computeModuleProgress } from "@/lib/progress";
import { resolveStorageUrls } from "@/lib/storage-url";
import { contentTypeLabel } from "@/lib/content-types";
import { toast } from "sonner";

const individualGroupDetailsQuery = (id: string, userId: string) => queryOptions({
  queryKey: ["mentorship-individual-details", id, userId],
  queryFn: async () => {
    const [groupRes, contentsRes, accessRes, progressRes] = await Promise.all([
      supabase
        .from("mentorship_individual_groups")
        .select("*")
        .eq("id", id)
        .single(),
      supabase
        .from("mentorship_individual_contents")
        .select("*")
        .eq("group_id", id)
        .eq("status", "published")
        .order("position", { ascending: true }),
      supabase
        .from("mentorship_individual_access")
        .select("granted")
        .eq("member_id", userId)
        .eq("group_id", id)
        .maybeSingle(),
      supabase
        .from("mentorship_individual_progress")
        .select("*")
        .eq("member_id", userId)
    ]);


    if (groupRes.error) throw groupRes.error;
    if (contentsRes.error) throw contentsRes.error;

    const contents = contentsRes.data || [];
    const progress = progressRes.data || [];
    
    // Manual computation for individual progress
    const completed = contents.filter(i => progress.some(p => p.content_id === i.id && p.status === "completed")).length;
    const total = contents.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { 
      group: groupRes.data, 
      contents,
      hasAccess: accessRes.data?.granted || false,
      stats: { completed, total, percent },
      progress
    };
  },
});

export const Route = createFileRoute("/_authenticated/mentoria-individual/$id")({
  component: MentoriaIndividualDetailsPage,
});

function MentoriaIndividualDetailsPage() {
  const { id } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const search = useSearch({ strict: false }) as any;
  const { data } = useSuspenseQuery(individualGroupDetailsQuery(id, userId));
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grid" | "list">(search?.view === "list" ? "list" : "grid");
  const qc = useQueryClient();
  
  const { group, contents, hasAccess, stats, progress } = data;
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      const urlsToResolve: string[] = [];
      if (group?.cover_image_url) urlsToResolve.push(group.cover_image_url);
      contents.forEach(c => {
        if (c.preview_url) urlsToResolve.push(c.preview_url);
      });

      if (urlsToResolve.length === 0) return;

      const mapping = await resolveStorageUrls(urlsToResolve);
      if (!cancelled) {
        setResolvedUrls(mapping);
      }
    }
    resolveUrls();
    return () => { cancelled = true; };
  }, [group?.cover_image_url, contents]);

  const progressMap = useMemo(() => new Map(progress.map((p: any) => [p.content_id, p])), [progress]);

  const filtered = useMemo(() => {
    return contents.filter(c => 
      c.title.toLowerCase().includes(q.toLowerCase())
    );
  }, [contents, q]);

  async function toggleStatus(contentId: string, currentStatus: string | undefined) {
    if (!hasAccess) return;
    const newStatus = currentStatus === "completed" ? "in_progress" : "completed";
    try {
      await (supabase as any).from("mentorship_individual_progress").upsert({
        member_id: userId,
        content_id: contentId,
        status: newStatus,
        last_watched_at: new Date().toISOString(),
      }, { onConflict: "member_id,content_id" });

      qc.invalidateQueries({ queryKey: ["mentorship-individual-details", id] });
      qc.invalidateQueries({ queryKey: ["mentorship-individual-member"] });

      if (newStatus === "completed") {
        toast.success("Concluído!");
      }
    } catch (err) {
      toast.error("Erro ao atualizar progresso.");
    }
  }

  return (
    <AppShell breadcrumbs={[
      { label: "Início", to: "/inicio" },
      { label: "Mentoria Individual", to: "/mentoria-individual" },
      { label: group.title }
    ]}>
      <div className="w-full space-y-6 overflow-x-hidden">
        <div className="surface-card overflow-hidden bg-gradient-to-br from-surface-card to-primary/5">
          <div className="relative p-6 sm:p-8 flex flex-col justify-center min-h-[160px]">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-0.5 rounded bg-primary/20 text-primary text-[10px] font-black tracking-widest uppercase">MENTORIA INDIVIDUAL</span>
              <span className="text-[10px] text-muted-foreground font-bold">{stats.total} AULAS</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black uppercase tracking-tighter break-words">{group?.title}</h1>
            {group?.description && (
              <p className="mt-2 text-sm text-muted-foreground line-clamp-3">
                {group.description}
              </p>
            )}
            <div className="mt-6 max-w-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Progresso da Mentoria</span>
                <span className="text-[10px] font-bold text-primary">{stats.percent}%</span>
              </div>
              <div className="h-1.5 w-full bg-surface-3 rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all duration-700" style={{ width: `${stats.percent}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card p-5 sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <h2 className="text-xl font-extrabold text-primary uppercase tracking-tighter">Conteúdo da Mentoria</h2>
            <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto flex-1 xl:flex-none">
              <div className="relative flex-1 min-w-0 xl:w-72">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar aula..."
                  className="input-field pl-9 h-11 w-full"
                />
              </div>
              <div className="flex items-center rounded-lg border border-border p-0.5 bg-surface-2 shrink-0">
                <button onClick={() => setView("grid")} className={`grid h-10 w-10 place-items-center rounded-md ${view === "grid" ? "bg-primary text-background" : "text-muted-foreground"}`}><LayoutGrid size={18} /></button>
                <button onClick={() => setView("list")} className={`grid h-10 w-10 place-items-center rounded-md ${view === "list" ? "bg-primary text-background" : "text-muted-foreground"}`}><List size={18} /></button>
              </div>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="surface-card p-12 text-center text-muted-foreground">Nenhuma aula encontrada nesta mentoria.</div>
        ) : (
          <div className={view === "grid" ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col gap-4"}>
            {filtered.map((c, idx) => {
              const prog = progressMap.get(c.id);
              const done = prog?.status === "completed";
              
              return (
                <div key={c.id} className={`surface-card group overflow-hidden border border-border/40 hover:border-primary/40 transition-all ${
                  view === "grid" ? "flex flex-col" : "flex flex-col xl:flex-row xl:h-48"
                } ${!hasAccess ? 'opacity-60 grayscale cursor-not-allowed' : ''}`}>
                  <Link
                    to="/conteudo/$id"
                    params={{ id: c.id }}
                    search={{ type: "mentorship_individual" }}
                    // Removed disabled={!hasAccess} to allow clicking
                    className={`relative bg-surface-3 shrink-0 overflow-hidden cursor-pointer ${

                      view === "grid" ? "aspect-[9/16] w-full" : "w-full xl:w-72 aspect-[9/16] xl:aspect-auto"
                    }`}
                  >
                    {(() => {
                      const rawThumb = c.preview_url || group?.cover_image_url;
                      const thumb = rawThumb ? (resolvedUrls[rawThumb] || rawThumb) : null;
                      
                      if (thumb) {
                        return <img src={thumb} alt={c.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />;
                      }
                      return <div className="grid h-full w-full place-items-center text-muted-foreground opacity-20"><PlayCircle size={48} /></div>;
                    })()}
                    
                    {/* Play Overlay */}
                    {hasAccess && (
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-10 h-10 rounded-full bg-primary text-black flex items-center justify-center shadow-lg">
                          <PlayCircle size={24} fill="currentColor" />
                        </div>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
                    <div className={`absolute top-3 right-3 h-7 w-7 rounded-full flex items-center justify-center shadow-lg ${
                      done ? "bg-primary text-background" : "bg-surface-4/80 text-muted-foreground"
                    }`}>
                      {done ? <CheckCircle2 size={14} /> : <PlayCircle size={14} />}
                    </div>
                  </Link>

                  <div className={`flex-1 flex flex-col p-5 ${view === "grid" ? "pt-6" : "justify-center"}`}>
                    <div className="flex-1 min-w-0">
                       <h3 className="font-bold text-sm line-clamp-2 group-hover:text-primary transition-colors">{c.title}</h3>
                       <div className="mt-2 flex items-center gap-3 text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
                          <span className="opacity-70">{contentTypeLabel(c.content_type as any)}</span>
                          {c.duration_text && (
                            <span className="flex items-center gap-1 text-primary"><Clock size={12} /> {c.duration_text}</span>
                          )}
                       </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="h-1 w-full bg-surface-3 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${done ? 'bg-primary' : 'bg-primary/40'}`}
                          style={{ width: `${done ? 100 : 0}%` }}
                        />
                      </div>

                      <div className="pt-3 border-t border-border/50 flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            toggleStatus(c.id, prog?.status);
                          }}
                          disabled={!hasAccess}
                          className={`h-9 w-9 shrink-0 grid place-items-center rounded-lg border transition-colors ${
                            done ? "bg-primary border-primary text-background" : "border-border text-muted-foreground hover:border-primary/50"
                          } ${!hasAccess ? 'cursor-not-allowed opacity-50' : ''}`}
                        >
                          {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                        </button>

                        <Link
                          to="/conteudo/$id"
                          params={{ id: c.id }}
                          search={{ type: "mentorship_individual" }}
                          // Removed disabled={!hasAccess}
                          className={`h-9 flex-1 flex items-center justify-center gap-2 rounded-lg text-background text-[10px] tracking-widest uppercase font-black hover:brightness-110 transition-all shadow-lg shadow-primary/10 ${hasAccess ? 'bg-primary' : 'bg-surface-4 text-muted-foreground opacity-50 cursor-not-allowed'}`}

                        >
                          {done ? "REVER" : "ACESSAR"} <ChevronRight size={14} />
                        </Link>
                      </div>
                    </div>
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
