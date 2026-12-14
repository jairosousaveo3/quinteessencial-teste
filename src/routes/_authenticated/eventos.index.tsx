import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listEvents, getMyRegistrations, registerForEvent, cancelRegistration } from "@/lib/events.functions";
import { AppShell } from "@/components/app-shell";
import { useAreaTexts } from "@/hooks/use-navigation-labels";
import { toDisplayImageUrl } from "@/lib/drive";
import { Calendar, MapPin, Users, Search, Loader2, CheckCircle2, Clock, AlertCircle, ArrowLeft } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { resolveStorageUrls } from "@/lib/storage-url";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/eventos/")({
  ssr: false,
  component: EventosPage,
  head: () => ({ meta: [{ title: "Eventos" }] }),
});

function EventosPage() {
  const navLabels = useAreaTexts();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "upcoming" | "registered" | "past">("all");
  const [confirmModal, setConfirmModal] = useState<{ id: string, title: string, type: 'register' | 'cancel', date: string } | null>(null);
  const [resolvedImages, setResolvedImages] = useState<Record<string, string>>({});

  const fetchEvents = useServerFn(listEvents);
  const fetchMyRegs = useServerFn(getMyRegistrations);
  const doRegister = useServerFn(registerForEvent);
  const doCancel = useServerFn(cancelRegistration);

  const { data: events = [], isLoading: loadingEvents } = useQuery({
    queryKey: ["events"],
    queryFn: () => fetchEvents(),
  });

  useEffect(() => {
    let cancelled = false;
    async function resolveUrls() {
      if (events.length === 0) {
        setResolvedImages({});
        return;
      }
      const urls = events.map((e: any) => e.image_url).filter(Boolean);
      if (urls.length === 0) {
        setResolvedImages({});
        return;
      }
      const mapping = await resolveStorageUrls(urls);
      if (cancelled) return;
      const imageMapping: Record<string, string> = {};
      events.forEach((e: any) => {
        if (e.image_url && mapping[e.image_url]) {
          imageMapping[e.id] = mapping[e.image_url];
        }
      });
      setResolvedImages(imageMapping);
    }
    resolveUrls();
    return () => { cancelled = true; };
  }, [events]);

  const { data: myRegs = [], isLoading: loadingRegs } = useQuery({
    queryKey: ["my-registrations"],
    queryFn: () => fetchMyRegs(),
  });

  const registerMutation = useMutation({
    mutationFn: (eventId: string) => doRegister({ data: { eventId } }),
    onSuccess: () => {
      toast.success("Inscrição confirmada!");
      qc.invalidateQueries({ queryKey: ["my-registrations"] });
      qc.invalidateQueries({ queryKey: ["events"] });
      setConfirmModal(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (eventId: string) => doCancel({ data: { eventId } }),
    onSuccess: () => {
      toast.success("Inscrição cancelada");
      qc.invalidateQueries({ queryKey: ["my-registrations"] });
      qc.invalidateQueries({ queryKey: ["events"] });
      setConfirmModal(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    let result = events.filter((e: any) => e.title.toLowerCase().includes(q.toLowerCase()));
    const now = new Date();
    
    if (filter === "upcoming") {
      result = result.filter((e: any) => new Date(e.event_date) >= now);
    } else if (filter === "registered") {
      const registeredIds = myRegs.filter((r: any) => r.status === 'registered').map((r: any) => r.event_id);
      result = result.filter((e: any) => registeredIds.includes(e.id));
    } else if (filter === "past") {
      result = result.filter((e: any) => new Date(e.event_date) < now);
    }
    
    return result;
  }, [events, myRegs, q, filter]);

  if (loadingEvents || loadingRegs) {
    return (
      <AppShell>
        <div className="grid place-items-center h-[50vh]"><Loader2 className="animate-spin text-primary" size={32} /></div>
      </AppShell>
    );
  }

  return (
    <AppShell breadcrumbs={[{ label: navLabels.nav_inicio_label, to: "/inicio" }, { label: navLabels.nav_eventos_label }]}>
      <div className="mb-4 lg:hidden">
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
        <div className="surface-card p-6 bg-gradient-to-br from-surface-card to-primary/5">
          <h1 className="text-3xl font-black uppercase tracking-tighter">{navLabels.nav_eventos_label}</h1>
          <p className="text-muted-foreground mt-1">{navLabels.nav_eventos_subtitle}</p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex bg-surface-2 p-1 rounded-lg border border-border overflow-x-auto max-w-full">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'upcoming', label: 'Próximos' },
              { id: 'registered', label: 'Inscrito' },
              { id: 'past', label: 'Encerrados' }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id as any)}
                className={`px-4 py-2 text-xs font-bold rounded-md transition-all whitespace-nowrap ${filter === f.id ? 'bg-primary text-black' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar evento…"
              className="input-field pl-9 h-11 w-full"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="surface-card p-20 text-center text-muted-foreground border-dashed">
            <Calendar size={48} className="mx-auto mb-4 opacity-20" />
            <p>Nenhum evento disponível no momento.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((e: any) => {
              const reg = myRegs.find((r: any) => r.event_id === e.id);
              const isRegistered = reg?.status === 'registered';
              const isPast = new Date(e.event_date) < new Date();
              const isBlocked = e.status === 'blocked';
              
              return (
                <div key={e.id} className="surface-card overflow-hidden flex flex-col group hover:border-primary/30 transition-all duration-300">
                  <div className="relative aspect-video w-full overflow-hidden bg-surface-3">
                    {e.image_url ? (
                      <img 
                        src={resolvedImages[e.id] || toDisplayImageUrl(e.image_url) || ""} 
                        alt="" 
                        className="w-full h-full object-cover object-center transition-transform group-hover:scale-105" 
                      />
                    ) : (
                      <div className="grid aspect-video w-full place-items-center opacity-20"><Calendar size={40} /></div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />
                    <div className="absolute top-3 right-3 flex flex-col gap-2 items-end">
                      {isRegistered && <span className="bg-primary/20 text-primary border border-primary/30 text-[10px] px-2 py-1 rounded font-black flex items-center gap-1 shadow-lg backdrop-blur-sm"><CheckCircle2 size={10} /> INSCRITO</span>}
                      {isBlocked && <span className="bg-red-500/20 text-red-500 border border-red-500/30 text-[10px] px-2 py-1 rounded font-black flex items-center gap-1 shadow-lg backdrop-blur-sm"><AlertCircle size={10} /> BLOQUEADO</span>}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-primary tracking-widest mb-1.5">
                        <Clock size={12} />
                        {new Date(e.event_date).toLocaleDateString('pt-BR')} {e.event_time ? `· ${e.event_time}` : ''}
                      </div>
                      <h3 className="text-[15px] font-bold group-hover:text-primary transition-colors leading-tight mb-1.5 line-clamp-1">{e.title}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">{e.short_description || e.location}</p>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-3 border-t border-border/40">
                      <div className="flex items-center gap-1.5 min-w-0"><MapPin size={13} className="text-primary shrink-0" /> <span className="truncate">{e.location || 'Local a definir'}</span></div>
                      <div className="flex items-center gap-1.5 ml-auto shrink-0"><Users size={13} className="text-primary" /> {e.participant_limit ? `${e.participant_limit} vagas` : 'Ilimitado'}</div>
                    </div>

                    <div className="mt-1">
                      {isPast ? (
                        <button disabled className="btn-secondary w-full justify-center text-[10px] h-9 tracking-widest uppercase font-black opacity-50">Evento Encerrado</button>
                      ) : isBlocked ? (
                        <button disabled className="btn-secondary w-full justify-center text-[10px] h-9 tracking-widest uppercase font-black opacity-50">Indisponível</button>
                      ) : isRegistered ? (
                        <button 
                          onClick={() => setConfirmModal({ id: e.id, title: e.title, type: 'cancel', date: e.event_date })}
                          className="btn-secondary w-full justify-center text-[10px] h-9 tracking-widest uppercase font-black border-red-500/30 text-red-500 hover:bg-red-500/10"
                        >
                          Cancelar Inscrição
                        </button>
                      ) : (
                        <button 
                          onClick={() => setConfirmModal({ id: e.id, title: e.title, type: 'register', date: e.event_date })}
                          className="btn-primary w-full justify-center text-[10px] h-9 tracking-widest uppercase font-black bg-[#bda86c] text-black hover:bg-[#a6935c]"
                        >
                          Inscrever-se
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setConfirmModal(null)} />
          <div className="surface-card w-full max-w-md p-8 relative animate-in fade-in zoom-in duration-200">
            <h2 className="text-2xl font-black uppercase tracking-tight mb-4">
              {confirmModal.type === 'register' ? 'Confirmar Inscrição' : 'Cancelar Inscrição'}
            </h2>
            <p className="text-muted-foreground text-sm mb-6">
              {confirmModal.type === 'register' 
                ? `Você realmente deseja se inscrever no evento ${confirmModal.title}?`
                : `Você realmente deseja cancelar sua inscrição no evento ${confirmModal.title}?`
              }
              <br />
              <span className="text-primary font-bold mt-2 block">
                Data: {new Date(confirmModal.date).toLocaleDateString('pt-BR')}
              </span>
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmModal(null)} className="btn-secondary flex-1 h-12 font-black uppercase tracking-widest">
                Voltar
              </button>
              <button 
                onClick={() => confirmModal.type === 'register' ? registerMutation.mutate(confirmModal.id) : cancelMutation.mutate(confirmModal.id)}
                className={`flex-1 h-12 font-black uppercase tracking-widest rounded-xl transition-all ${confirmModal.type === 'register' ? 'bg-[#bda86c] text-black hover:bg-[#a6935c]' : 'bg-red-600 text-white hover:bg-red-700'}`}
              >
                {registerMutation.isPending || cancelMutation.isPending ? <Loader2 className="animate-spin mx-auto" /> : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
