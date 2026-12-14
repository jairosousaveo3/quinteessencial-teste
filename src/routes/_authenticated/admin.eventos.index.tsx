import { createFileRoute } from "@tanstack/react-router";
import { adminListEvents, adminDeleteEvent } from "@/lib/events.functions";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Plus, Trash2, Pencil, Users, ShieldAlert, ShieldCheck, Loader2, ArrowLeft, Image } from "lucide-react";
import { toDisplayImageUrl } from "@/lib/drive";
import { resolveStorageUrls } from "@/lib/storage-url";
import { useEffect } from "react";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/admin/eventos/")({
  ssr: false,
  component: AdminEventList,
  head: () => ({ meta: [{ title: "Eventos — Admin" }] }),
});

function AdminEventList() {
  const qc = useQueryClient();
  const list = useServerFn(adminListEvents);
  const del = useServerFn(adminDeleteEvent);
  const [loading, setLoading] = useState<string | null>(null);
  const [resolvedImages, setResolvedImages] = useState<Record<string, string>>({});

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["admin", "events"],
    queryFn: () => list(),
  });

  useEffect(() => {
    async function resolveUrls() {
      if (events.length > 0) {
        const urls = events.map((e: any) => e.image_url).filter(Boolean);
        if (urls.length > 0) {
          const mapping = await resolveStorageUrls(urls);
          const imageMapping: Record<string, string> = {};
          events.forEach((e: any) => {
            if (e.image_url && mapping[e.image_url]) {
              imageMapping[e.id] = mapping[e.image_url];
            }
          });
          setResolvedImages(imageMapping);
        }
      }
    }
    resolveUrls();
  }, [events]);

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Evento excluído");
      qc.invalidateQueries({ queryKey: ["admin", "events"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="mb-4">
        <Link 
          to="/inicio" 
          className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors group"
        >
          <div className="w-6 h-6 rounded-full bg-surface-3 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors">
            <ArrowLeft size={14} />
          </div>
          Voltar ao app
        </Link>
      </div>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black uppercase tracking-tight">Eventos</h1>
          <Link to={"/admin/eventos/novo" as any} className="btn-primary flex items-center gap-2 bg-[#bda86c] text-black">
            <Plus size={18} /> Novo Evento
          </Link>
        </div>

        {isLoading ? (
          <div className="grid place-items-center p-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {events.map((e: any) => {
              const registered = e.event_registrations?.filter((r: any) => r.status === 'registered').length || 0;
              return (
                <div key={e.id} className="surface-card p-4 space-y-4">
                  <div className="aspect-video w-full rounded-lg bg-surface-3 overflow-hidden border border-border/50 relative group">
                    {e.image_url ? (
                      <img src={resolvedImages[e.id] || toDisplayImageUrl(e.image_url) || ""} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center opacity-20"><Image size={24} /></div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold text-white uppercase tracking-wider">
                      [ THUMB DO EVENTO ]
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-bold text-sm line-clamp-2 uppercase tracking-tight">{e.title}</h3>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      {new Date(e.event_date).toLocaleDateString('pt-BR')}
                    </div>
                    <div className="text-xs font-medium">
                      {registered} / {e.participant_limit || 0} inscritos
                    </div>
                  </div>

                  <div className="flex items-center">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${e.status === 'active' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                      [ {e.status === 'active' ? 'ATIVO' : 'INATIVO'} ]
                    </span>
                  </div>

                  <div className="mt-auto pt-4 border-t border-border/50 space-y-2">
                    <Link 
                      to={"/admin/eventos/$id/inscritos" as any}
                      params={{ id: e.id } as any}
                      className="w-full flex items-center justify-center gap-2 h-9 text-xs font-bold uppercase tracking-wider bg-surface-3 hover:bg-surface-4 text-foreground border border-border/50 rounded-lg transition-colors"
                    >
                      <Users size={14} />
                      Inscritos
                    </Link>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <Link 
                        to={"/admin/eventos/$id/editar" as any} 
                        params={{ id: e.id } as any}
                        className="flex items-center justify-center gap-2 h-9 text-xs font-bold uppercase tracking-wider bg-surface-3 hover:bg-surface-4 text-foreground border border-border/50 rounded-lg transition-colors"
                      >
                        <Pencil size={14} />
                        Editar
                      </Link>
                      
                      <button 
                        onClick={() => { if(confirm("Deseja realmente excluir este evento?")) remove.mutate(e.id); }}
                        className="flex items-center justify-center gap-2 h-9 text-xs font-bold uppercase tracking-wider bg-red-500/5 hover:bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg transition-colors"
                      >
                        <Trash2 size={14} />
                        Excluir
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
