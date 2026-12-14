import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";
import { upsertConsultancyContent } from "@/lib/admin.functions";
import { MentorshipContentForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";

const consultancyContentQueryOptions = (contentId: string) => queryOptions({
  queryKey: ["admin", "consultancy_contents", "detail", contentId],
  queryFn: async () => {
    const { data, error } = await supabase.from("consultancy_contents" as any).select("*").eq("id", contentId).single();
    if (error) throw new Error(error.message);
    return data as any;
  }
});


export const Route = createFileRoute("/_authenticated/admin/consultoria/aulas/$contentId/editar")({
  ssr: false,
  loader: ({ context, params }) => {
    (context as any).queryClient.ensureQueryData(consultancyContentQueryOptions(params.contentId));
  },
  component: EditarAulaConsultoria,
  head: () => ({ meta: [{ title: "Editar Aula — Consultoria" }] }),
});

function EditarAulaConsultoria() {
  const { contentId } = Route.useParams();
  const { data: content } = useSuspenseQuery(consultancyContentQueryOptions(contentId));
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertConsultancyContent);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      ...input,
      id: contentId,
      group_id: content.group_id,
    } }),
    onSuccess: () => {
      toast.success("Aula atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "consultancy_contents", content.group_id] });
      router.navigate({ to: `/admin/consultoria/${content.group_id}/editar` });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Editar Aula de Consultoria"
      subtitle={`Editando: ${content.title}`}
      backTo="/admin/consultoria"
    >
      <AdminFormCard>
        <MentorshipContentForm 
          value={content} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
          submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-black/20"

        />
      </AdminFormCard>
    </AdminFormPage>
  );
}
