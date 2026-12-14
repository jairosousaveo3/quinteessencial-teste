import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft } from "lucide-react";
import { upsertMentorshipIndividualContent } from "@/lib/mentorship-individual.functions";
import { MentorshipContentForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";

const mentorshipContentQueryOptions = (contentId: string) => queryOptions({
  queryKey: ["admin", "mentorship_individual_contents", "detail", contentId],
  queryFn: async () => {
    const { data, error } = await supabase.from("mentorship_individual_contents").select("*").eq("id", contentId).single();
    if (error) throw new Error(error.message);
    return data as any;
  }
});

export const Route = createFileRoute("/_authenticated/admin/mentoria-individual/aulas/$contentId/editar")({
  ssr: false,
  loader: ({ context, params }) => {
    (context as any).queryClient.ensureQueryData(mentorshipContentQueryOptions(params.contentId));
  },
  component: EditarAulaMentoria,
  head: () => ({ meta: [{ title: "Editar Aula — Mentoria" }] }),
});

function EditarAulaMentoria() {
  const { contentId } = Route.useParams();
  const { data: content } = useSuspenseQuery(mentorshipContentQueryOptions(contentId));
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertMentorshipIndividualContent);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: { ...input, id: contentId, group_id: content.group_id } }),
    onSuccess: () => {
      toast.success("Aula atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_individual_contents", content.group_id] });
      router.navigate({ to: "/admin/mentoria-individual/$id/editar", params: { id: content.group_id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 px-4 py-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Link 
            to="/admin/mentoria-individual/$id/editar"
            params={{ id: content.group_id }}
            className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface-3 text-muted-foreground hover:text-foreground transition-all border border-border/40"
          >
            <ChevronLeft size={20} />
          </Link>
          <h1 className="text-3xl font-black tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">
            Editar Aula
          </h1>
        </div>
        <p className="text-muted-foreground text-sm ml-14">Ajuste os detalhes, links e configurações da aula selecionada.</p>
      </div>

      <div className="surface-card p-8 bg-surface-2/40 border-border/30 backdrop-blur-xl shadow-2xl shadow-black/40">
        <MentorshipContentForm 
          value={content} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
          submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-lg shadow-[#bda86c]/20 font-black uppercase tracking-widest h-14"
        />
      </div>
    </div>
  );
}
