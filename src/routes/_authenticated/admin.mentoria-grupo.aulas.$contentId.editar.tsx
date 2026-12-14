import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";
import { upsertMentorshipContent } from "@/lib/admin.functions";
import { MentorshipContentForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";

const mentorshipContentQueryOptions = (contentId: string) => queryOptions({
  queryKey: ["admin", "mentorship_contents", "detail", contentId],
  queryFn: async () => {
    const { data, error } = await supabase.from("mentorship_contents").select("*").eq("id", contentId).single();
    if (error) throw new Error(error.message);
    return data as any;
  }
});

export const Route = createFileRoute("/_authenticated/admin/mentoria-grupo/aulas/$contentId/editar")({
  ssr: false,
  loader: ({ context, params }) => {
    (context as any).queryClient.ensureQueryData(mentorshipContentQueryOptions(params.contentId));
  },
  component: EditarAulaMentoria,
  head: () => ({ meta: [{ title: "Editar Aula — Mentoria em Grupo" }] }),
});

function EditarAulaMentoria() {
  const { contentId } = Route.useParams();
  const { data: content } = useSuspenseQuery(mentorshipContentQueryOptions(contentId));
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertMentorshipContent);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      ...input,
      id: contentId,
      group_id: content.group_id,
    } }),
    onSuccess: () => {
      toast.success("Aula atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_contents", content.group_id] });
      router.navigate({ to: `/admin/mentoria-grupo/${content.group_id}/editar` as any });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/admin/mentoria-grupo/$id/editar" params={{ id: content.group_id }} className="btn-secondary p-2 rounded-full">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold">Editar Aula de Mentoria</h1>
      </div>

      <div className="surface-card p-6">
        <MentorshipContentForm 
          value={content} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
          submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-black/20 font-bold"
        />
      </div>
    </div>
  );
}
