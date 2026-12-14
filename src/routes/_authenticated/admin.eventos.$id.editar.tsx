import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { adminUpsertEvent, listEvents } from "@/lib/events.functions";
import { EventForm } from "@/components/event-forms";

export const Route = createFileRoute("/_authenticated/admin/eventos/$id/editar")({
  ssr: false,
  component: EditarEvento,
  head: () => ({ meta: [{ title: "Editar Evento — Admin" }] }),
});

function EditarEvento() {
  const { id } = useParams({ from: "/_authenticated/admin/eventos/$id/editar" });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const upsert = useServerFn(adminUpsertEvent);
  const fetchEvents = useServerFn(listEvents);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["admin", "events", "edit", id],
    queryFn: () => fetchEvents(),
  });

  const event = events.find((e: any) => e.id === id);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: { ...input, id } }),
    onSuccess: () => {
      toast.success("Evento atualizado com sucesso");
      qc.invalidateQueries({ queryKey: ["admin", "events"] });
      navigate({ to: "/admin/eventos" as any });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center p-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
    );
  }

  if (!event) {
    return (
      <div className="p-20 text-center">Evento não encontrado.</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <Link to={"/admin/eventos" as any} className="p-2 hover:bg-surface-3 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-black uppercase tracking-tight">Editar Evento</h1>
        </div>

        <div className="surface-card p-6 sm:p-8">
          <EventForm 
            initialValues={{
              ...event,
              event_date: event.event_date ? new Date(event.event_date).toISOString().split('T')[0] : '',
              registration_start: event.registration_start ? new Date(event.registration_start).toISOString().split('T')[0] : null,
              registration_end: event.registration_end ? new Date(event.registration_end).toISOString().split('T')[0] : null,
            }} 
            onSubmit={(v) => save.mutate(v)} 
            isLoading={save.isPending} 
          />
        </div>
      </div>
    </div>
  );
}
