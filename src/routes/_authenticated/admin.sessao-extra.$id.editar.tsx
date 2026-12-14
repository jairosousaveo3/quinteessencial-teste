import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";
import { upsertExtraSession } from "@/lib/admin.functions";
import { ExtraSessionForm } from "@/components/extra-session-forms";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";

const qExtraSession = (id: string) => queryOptions({
  queryKey: ["admin", "extra_sessions", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("extra_sessions").select("*").eq("id", id).single();
    if (error) throw new Error(error.message);
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/admin/sessao-extra/$id/editar")({
  ssr: false,
  loader: ({ context, params }) => {
    (context as any).queryClient.ensureQueryData(qExtraSession(params.id));
  },
  component: EditarSessaoExtra,
  head: ({ params }) => ({ meta: [{ title: `Editar Sessão - Sessão Especial` }] }),
});

function EditarSessaoExtra() {
  const { id } = Route.useParams();
  const { data: session } = useSuspenseQuery(qExtraSession(id));
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertExtraSession);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      ...input,
      id
    } }),
    onSuccess: () => {
      toast.success("Sessão atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "extra_sessions"] });
      qc.invalidateQueries({ queryKey: ["admin", "extra_sessions", id] });
      router.navigate({ to: "/admin/sessao-extra" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Editar Sessão Especial"
      subtitle={`Editando: ${session.title}`}
      backTo="/admin/sessao-extra"
    >
      <AdminFormCard>
        <ExtraSessionForm 
          value={session} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}
