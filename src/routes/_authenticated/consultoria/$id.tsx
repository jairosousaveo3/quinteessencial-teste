import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { resolveStorageUrl } from "@/lib/storage-url";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { toDisplayImageUrl } from "@/lib/drive";
import { BookOpen, PlayCircle, ChevronRight, Lock, Unlock, Clock, User as UserIcon } from "lucide-react";
import { Route as AuthRoute } from "../route";

export const Route = createFileRoute("/_authenticated/consultoria/$id")({
  component: ConsultoriaDetailsPage,
});

function ConsultoriaDetailsPage() {
  const { id } = useParams({ from: "/_authenticated/consultoria/$id" });
  const ctx = AuthRoute.useRouteContext();
  const [resolvedCover, setResolvedCover] = useState<string | null>(null);

  const { data: details, isLoading } = useQuery({
    queryKey: ["consultancy-details", id, ctx.userId],
    queryFn: async () => {
      // First, get the group info (catalog data) and check access
      const [groupRes, accessRes] = await Promise.all([
        supabase
          .from("consultancy_groups")
          .select("*")
          .eq("id", id)
          .single(),
        supabase
          .from("consultancy_access")
          .select("granted")
          .eq("member_id", ctx.userId)
          .eq("group_id", id)
          .maybeSingle()
      ]);

      if (groupRes.error) throw groupRes.error;
      
      const hasAccess = accessRes.data?.granted || ctx.isAdmin;
      
      // ONLY fetch contents if user has access
      let contents: any[] = [];
      if (hasAccess) {
        const { data, error: contentsError } = await supabase
          .from("consultancy_contents")
          .select("*")
          .eq("group_id", id)
          .order("position", { ascending: true });
          
        if (contentsError) {
          console.error("Error fetching contents despite access check:", contentsError);
        } else {
          contents = data || [];
        }
      }

      // If has access and has contents, redirect to first lesson
      if (hasAccess && contents.length > 0) {
        window.location.href = `/conteudo/${contents[0].id}?type=consultancy`;
        return null;
      }

      return { 
        ...(groupRes.data as any), 
        contents,
        hasAccess
      };
    },
  });

  useEffect(() => {
    if (details?.cover_image_url) {
      resolveStorageUrl(details.cover_image_url).then(setResolvedCover);
    }
  }, [details?.cover_image_url]);

  if (isLoading) return <div className="p-8 text-center text-primary animate-pulse">Carregando...</div>;
  if (!details) return <div className="p-8 text-center text-red-500">Consultoria não encontrada.</div>;
  
  const course = details;

  return (
    <AppShell breadcrumbs={[
      { label: "Início", to: "/inicio" },
      { label: "Consultoria", to: "/consultoria" },
      { label: course.title }
    ]}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="surface-card overflow-hidden">
          <div className="aspect-video w-full bg-surface-3 relative">
            {(resolvedCover || toDisplayImageUrl(course.cover_image_url)) ? (
              <img 
                src={resolvedCover || toDisplayImageUrl(course.cover_image_url)!} 

                alt={course.title} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-muted-foreground">
                <BookOpen size={64} className="opacity-20" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
            <div className="absolute top-6 right-6 bg-primary text-[var(--color-background)] h-10 w-10 rounded-full flex items-center justify-center shadow-xl z-20">
              {course.hasAccess ? <Unlock size={18} /> : <Lock size={18} />}
            </div>
            <div className="absolute bottom-6 left-6 right-6">
              <h1 className="text-3xl font-black mb-2">{course.title}</h1>
              <p className="text-muted-foreground line-clamp-2">{course.description}</p>
              
              <div className="mt-4 flex flex-wrap gap-4">
                {course.duration && (
                  <div className="flex items-center gap-2 text-[10px] text-primary uppercase font-bold tracking-widest bg-primary/10 px-3 py-1 rounded-full">
                    <Clock size={12} />
                    {course.duration}
                  </div>
                )}
                {course.instructor && (
                  <div className="flex items-center gap-2 text-[10px] text-primary uppercase font-bold tracking-widest bg-primary/10 px-3 py-1 rounded-full">
                    <UserIcon size={12} />
                    {course.instructor}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {!course.hasAccess && course.price && (
          <div className="surface-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-primary/20 bg-primary/5">
            <div>
              <h3 className="text-lg font-bold">Acesso Restrito</h3>
              <p className="text-sm text-muted-foreground">Adquira esta consultoria para desbloquear todo o conteúdo exclusivo.</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black text-primary mb-1">{course.price}</div>
              <button className="btn-primary px-8 h-10 uppercase tracking-widest font-black text-xs">Adquirir Agora</button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <PlayCircle className="text-primary" />
            Conteúdo da Consultoria
          </h2>
          <div className="space-y-2">
            {course.contents.length === 0 ? (
              <p className="text-muted-foreground p-8 surface-card text-center border-dashed">
                Em breve, novas aulas serão adicionadas aqui.
              </p>
            ) : (
              course.contents.map((item: any, idx: number) => (
                <div 
                  key={item.id} 
                  className={`surface-card p-4 transition-colors group border border-transparent ${course.hasAccess ? 'hover:bg-surface-3 cursor-pointer hover:border-primary/20' : 'opacity-60 grayscale cursor-not-allowed'}`}
                  onClick={() => {
                    if (course.hasAccess) {
                      window.location.href = `/conteudo/${item.id}?type=consultancy`;
                    }
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-lg bg-surface-2 grid place-items-center shrink-0 transition-colors ${course.hasAccess ? 'group-hover:bg-primary/20 group-hover:text-primary' : ''}`}>
                       <span className="text-xs font-mono font-bold opacity-50">
                         {String(idx + 1).padStart(2, '0')}
                       </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold truncate">{item.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{item.description || 'Sem descrição'}</p>
                    </div>
                    {course.hasAccess ? (
                      <ChevronRight size={18} className="text-muted-foreground opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                    ) : (
                      <Lock size={16} className="text-muted-foreground/30" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
