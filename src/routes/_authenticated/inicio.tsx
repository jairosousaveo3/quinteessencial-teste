import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { resolveStorageUrls } from "@/lib/storage-url";
import { PlayCircle, ArrowRight, ChevronLeft, ChevronRight, Clock, CheckCircle2 } from "lucide-react";
import { Route as AuthRoute } from "./route";
import { fetchUnifiedProgress, type UnifiedContentProgress } from "@/lib/unified-progress";
import { toDisplayImageUrl } from "@/lib/drive";
import { FALLBACK_MODULE_COVER, handleCoverError } from "@/lib/default-covers";
import type { Database } from "@/integrations/supabase/types";

type BannerRow = Database["public"]["Tables"]["banners"]["Row"];

function homeQuery(userId: string) {
  return queryOptions({
    queryKey: ["member", "home", userId],
    queryFn: async () => {
      // Fetch everything in parallel
      const [
        { data: modules, error: e1 }, 
        progress, 
        { data: banners, error: e3 },
        { data: extraContents, error: e4 },
        { data: mentorshipContents, error: e5 },
        { data: consultancyContents, error: e6 },
        { data: individualContents, error: e7 }
      ] = await Promise.all([
        supabase
          .from("modules")
          .select("id, title, description, cover_image_url, position, contents(id, title, content_type, position, thumbnail_url)")
          .order("position", { ascending: true }),
        fetchUnifiedProgress(userId),
        supabase
          .from("banners")
          .select("*")
          .eq("active", true)
          .eq("placement", "home")
          .order("position", { ascending: true }),
        supabase.from("extra_session_contents").select("id, title, thumbnail_url, session_id:extra_sessions(title)"),
        supabase.from("mentorship_contents").select("id, title, thumbnail_url, group_id:mentorship_groups(title)"),
        supabase.from("consultancy_contents").select("id, title, thumbnail_url, group_id:consultancy_groups(title)"),
        supabase.from("mentorship_individual_contents").select("id, title, thumbnail_url, group_id:mentorship_individual_groups(title)")
      ]);
      
      if (e1) throw new Error(e1.message);
      if (e3) throw new Error(e3.message);
      
      const filteredModules = (modules ?? []).filter(m => !m.title.toLowerCase().includes("sessão extraordinária"));
      
      return {
        modules: filteredModules,
        progress,
        banners: banners ?? [],
        allContents: [
          ...(filteredModules.flatMap(m => m.contents?.map(c => ({ ...c, parentTitle: m.title, type: 'standard' })) || [])),
          ...(extraContents?.map((c: any) => ({ ...c, parentTitle: c.session_id?.title, type: 'extra' })) || []),
          ...(mentorshipContents?.map((c: any) => ({ ...c, parentTitle: c.group_id?.title, type: 'mentorship' })) || []),
          ...(consultancyContents?.map((c: any) => ({ ...c, parentTitle: c.group_id?.title, type: 'consultancy' })) || []),
          ...(individualContents?.map((c: any) => ({ ...c, parentTitle: c.group_id?.title, type: 'mentorship_individual' })) || [])
        ]
      };
    },
  });
}

export const Route = createFileRoute("/_authenticated/inicio")({
  ssr: false,
  loader: ({ context }) => {
    const c = context as { queryClient: import("@tanstack/react-query").QueryClient; userId: string };
    c.queryClient.ensureQueryData(homeQuery(c.userId));
  },
  component: MemberHome,
  head: () => ({ meta: [{ title: "Início" }] }),
});

function MemberHome() {
  const ctx = AuthRoute.useRouteContext();
  const { data } = useSuspenseQuery(homeQuery(ctx.userId));
  const { modules, progress, banners, allContents } = data;
  const firstName = (ctx.profile.full_name || "").split(" ")[0] || "membro";

  // Logic for "Continue Watching"
  const continueEntry = useMemo(() => {
    if (progress.length === 0) {
      // If no history, take the first content from the first module
      const firstModule = modules[0];
      const firstContent = firstModule?.contents?.[0];
      if (firstContent) {
        return { 
          content: firstContent, 
          parentTitle: firstModule.title,
          type: 'standard' as const,
          progress: { positionSeconds: 0, status: 'not_started' as const }
        };
      }
      return null;
    }

    // 1. Check last accessed not completed
    const last = progress[0]; // Already sorted by lastSeenAt desc in fetchUnifiedProgress
    if (last.status === 'in_progress') {
      const content = allContents.find(c => c.id === last.contentId);
      if (content) return { content, parentTitle: content.parentTitle, type: last.type, progress: last };
    }

    // 2. If last was completed, try to find next in the same parent
    if (last.status === 'completed') {
      const nextToResume = allContents.find(c => {
        const p = progress.find(pg => pg.contentId === c.id);
        return !p || p.status !== 'completed';
      });
      if (nextToResume) {
        const p = progress.find(pg => pg.contentId === nextToResume.id);
        return { 
          content: nextToResume, 
          parentTitle: nextToResume.parentTitle, 
          type: nextToResume.type as any,
          progress: p || { positionSeconds: 0, status: 'not_started' as const }
        };
      }
    }

    return null;
  }, [progress, modules, allContents]);

  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      const urlsToResolve = [
        ...modules.map(m => m.cover_image_url),
        ...allContents.map(c => (c as any).thumbnail_url),
        ...banners.map(b => b.image_url)
      ].filter(Boolean) as string[];

      if (urlsToResolve.length === 0) return;

      const mapping = await resolveStorageUrls(urlsToResolve);
      if (!cancelled) {
        setResolvedUrls(mapping);
      }
    }
    resolveUrls();
    return () => { cancelled = true; };
  }, [modules, allContents, banners]);

  const stats = useMemo(() => {
    const completed = progress.filter(p => p.status === 'completed').length;
    const total = progress.length || 0;
    const inProgress = progress.filter(p => p.status === 'in_progress').length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, inProgress, percent };
  }, [progress]);

  return (
    <AppShell>
      <div className="w-full space-y-8 pb-20">
        {/* 1. Banners */}
        {banners.length > 0 && (
          <div className="px-4">
            <BannerCarousel banners={banners} resolvedUrls={resolvedUrls} />
          </div>
        )}



        {/* 3. Combined Continue + Progress Block */}
        {(continueEntry || stats.total > 0) && (
          <div className="px-4">
            <div className="surface-card rounded-none border border-border/40 overflow-hidden">
              <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-border/20">
                {/* Left side: Continue Watching (65%) */}
                {continueEntry && (
                  <div className="md:w-[65%] p-4 sm:p-5 group">
                    <h2 className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-black mb-3">Continuar de onde parou</h2>
                    <Link 
                      to="/conteudo/$id" 
                      params={{ id: continueEntry.content.id }}
                      search={{ type: continueEntry.type }}
                      className="flex gap-4 sm:gap-5 items-center"
                    >
                      <div className="w-20 sm:w-28 aspect-video rounded-none bg-surface-3 overflow-hidden relative shrink-0 border border-border/10">
                        <img src={resolvedUrls[continueEntry.content.thumbnail_url || ''] || toDisplayImageUrl(continueEntry.content.thumbnail_url)!} className="w-full h-full object-cover" alt="" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-all">
                          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-black shadow-lg">
                            <PlayCircle size={14} fill="currentColor" />
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <span className="text-primary font-black text-[8px] uppercase tracking-[0.2em] mb-0.5 block">Retomando</span>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider mb-0.5 truncate">{continueEntry.parentTitle}</p>
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-sm sm:text-base font-black group-hover:gold-text transition-colors truncate leading-tight flex-1 min-w-0">{continueEntry.content.title}</h3>
                          <span className="btn-primary h-8 px-4 text-[9px] font-black uppercase tracking-widest shrink-0">Continuar</span>
                        </div>
                      </div>
                    </Link>
                  </div>
                )}

                {/* Right side: Progress (35%) */}
                <div className={`${continueEntry ? 'md:w-[35%]' : 'w-full'} p-4 sm:p-5 flex flex-col justify-center bg-surface-1/30`}>
                  <div className="flex justify-between items-end mb-2">
                    <p className="text-[10px] uppercase font-black text-muted-foreground tracking-[0.2em]">Seu Progresso</p>
                    <p className="text-2xl font-black gold-text leading-none">{stats.percent}%</p>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="h-1 w-full bg-surface-3 rounded-none overflow-hidden">
                      <div className="h-full bg-primary shadow-[0_0_8px_rgba(214,181,95,0.4)]" style={{ width: `${stats.percent}%` }} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                        <CheckCircle2 size={10} className="text-primary/60" />
                        {stats.completed} de {stats.total} concluídos
                      </p>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                        <Clock size={10} className="text-primary/60" />
                        {stats.inProgress} em andamento
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. Contents For You */}
        <div className="px-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">Conteúdos Para Você</h2>
            <Link to="/meus-conteudos" className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2 hover:opacity-80 transition-opacity">Ver tudo <ArrowRight size={12}/></Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-3 md:gap-4">
             {modules.slice(0, 4).map(m => {
               const moduleContents = m.contents?.map(c => c.id) || [];
               const moduleProgress = progress.filter(p => moduleContents.includes(p.contentId));
               const completed = moduleProgress.filter(p => p.status === 'completed').length;
               const total = moduleContents.length;
               const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
               
               return (
                 <Link key={m.id} to="/modulo/$id" params={{ id: m.id }} className="group block surface-card overflow-hidden hover:border-primary/40 transition-all border border-border/20 rounded-none">
                   <div className="aspect-[9/16] relative bg-surface-3">
                     <img src={resolvedUrls[m.cover_image_url || ''] || toDisplayImageUrl(m.cover_image_url) || FALLBACK_MODULE_COVER} onError={handleCoverError} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt="" />
                     
                     <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
                       {percent > 0 && (
                         <div className="flex items-center gap-1.5 rounded-none bg-black/70 backdrop-blur-md px-2 py-1 text-[10px] font-black text-primary border border-primary/20 shadow-lg">
                           {percent === 100 ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                           {percent}%
                         </div>
                       )}
                     </div>
                   </div>
                 </Link>
               );
             })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export function BannerCarousel({ banners, resolvedUrls }: { banners: BannerRow[], resolvedUrls: Record<string, string> }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const current = banners[idx];

  return (
    <div 
      className="relative w-full aspect-[4/1] md:aspect-[5/1] bg-surface-2 rounded-none overflow-hidden group cursor-pointer border border-border/20 mx-auto"
      onClick={() => {
        if (current.link_url) {
          if (current.link_url.startsWith('/')) {
            window.location.href = current.link_url;
          } else {
            window.open(current.link_url, "_blank");
          }
        }
      }}
    >
      <img src={resolvedUrls[current.image_url || ''] || toDisplayImageUrl(current.image_url)!} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" alt="" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

      {banners.length > 1 && (
        <div className="absolute inset-x-4 bottom-4 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
           <button onClick={(e) => { e.stopPropagation(); setIdx((v) => (v - 1 + banners.length) % banners.length) }} className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-primary hover:text-black transition-colors border border-white/10"><ChevronLeft size={16}/></button>
           <button onClick={(e) => { e.stopPropagation(); setIdx((v) => (v + 1) % banners.length) }} className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-primary hover:text-black transition-colors border border-white/10"><ChevronRight size={16}/></button>
        </div>
      )}

      {banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          {banners.map((_, i) => (
            <div key={i} className={`h-1 rounded-full transition-all ${i === idx ? 'w-4 bg-primary' : 'w-1 bg-white/30'}`} />
          ))}
        </div>
      )}
    </div>
  );
}

