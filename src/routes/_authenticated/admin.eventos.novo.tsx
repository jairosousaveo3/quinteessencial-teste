import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { adminUpsertEvent } from "@/lib/events.functions";
import { EventForm } from "@/components/event-forms";

export const Route = createFileRoute("/_authenticated/admin/eventos/novo")({
  ssr: false,
  component: NovoEvento,
  head: () => ({ meta: [{ title: "Novo Evento — Admin" }] }),
});

function NovoEvento() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const upsert = useServerFn(adminUpsertEvent);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: input }),
    onSuccess: () => {
      toast.success("Evento criado com sucesso");
      qc.invalidateQueries({ queryKey: ["admin", "events"] });
      navigate({ to: "/admin/eventos" as any });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/admin/eventos" className="p-2 hover:bg-surface-3 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-black uppercase tracking-tight">Novo Evento</h1>
        </div>

        <div className="surface-card p-6 sm:p-8">
          <EventForm 
            onSubmit={(v) => save.mutate(v)} 
            isLoading={save.isPending} 
          />
        </div>
      </div>
    </div>
  );
}
