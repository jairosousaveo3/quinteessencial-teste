import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";
import { upsertExtraContent } from "@/lib/admin.functions";
import { ExtraContentForm } from "@/components/extra-session-forms";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";

const qExtraContent = (id: string) => queryOptions({
  queryKey: ["admin", "extra_content_item", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("extra_session_contents").select("*").eq("id", id).single();
    if (error) throw new Error(error.message);
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/admin/sessao-extra/aulas/$contentId/editar")({
  ssr: false,
  loader: ({ context, params }) => {
    (context as any).queryClient.ensureQueryData(qExtraContent(params.contentId));
  },
  component: EditarAulaExtra,
  head: () => ({ meta: [{ title: `Editar Aula - Sessão Especial` }] }),
});

function EditarAulaExtra() {
  const { contentId } = Route.useParams();
  const { data: content } = useSuspenseQuery(qExtraContent(contentId));
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertExtraContent);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      ...input,
      id: contentId,
      session_id: content.session_id
    } }),
    onSuccess: () => {
      toast.success("Aula atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "extra_contents", content.session_id] });
      qc.invalidateQueries({ queryKey: ["admin", "extra_content_item", contentId] });
      router.navigate({ to: "/admin/sessao-extra" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Editar Aula Extra"
      subtitle={`Editando: ${content.title}`}
      backTo="/admin/sessao-extra"
    >
      <AdminFormCard>
        <ExtraContentForm 
          value={content} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}
