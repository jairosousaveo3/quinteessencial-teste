import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft, Plus } from "lucide-react";
import { upsertMentorshipIndividualContent } from "@/lib/mentorship-individual.functions";
import { MentorshipContentForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/mentoria-individual/nova-aula")({
  ssr: false,
  component: NovaAulaMentoria,
  head: () => ({ meta: [{ title: "Nova Aula — Mentoria" }] }),
});

function NovaAulaMentoria() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertMentorshipIndividualContent);
  const [groupId, setGroupId] = useState<string>("");

  const { data: groups = [] } = useQuery({
    queryKey: ["admin", "mentorship_individual_groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mentorship_individual_groups").select("id, title").order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return data || [];
    }
  });

  const save = useMutation({
    mutationFn: (input: any) => {
      if (!groupId) throw new Error("Selecione uma mentoria");
      return upsert({ data: { ...input, group_id: groupId } });
    },
    onSuccess: () => {
      toast.success("Aula criada");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_individual_contents", groupId] });
      router.navigate({ to: "/admin/mentoria-individual/$id/editar", params: { id: groupId } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 px-4 py-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Link 
            to="/admin/mentoria-individual" 
            className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface-3 text-muted-foreground hover:text-foreground transition-all border border-border/40"
          >
            <ChevronLeft size={20} />
          </Link>
          <h1 className="text-3xl font-black tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">
            Nova Aula de Mentoria
          </h1>
        </div>
        <p className="text-muted-foreground text-sm ml-14">Cadastre uma nova aula ou vídeo aula em um dos módulos de mentoria.</p>
      </div>

      <div className="surface-card p-8 bg-surface-2/40 border-border/30 backdrop-blur-xl shadow-2xl shadow-black/40 space-y-8">
        <div className="space-y-2">
          <label className="text-[11px] font-black uppercase tracking-[0.2em] text-primary/80 ml-1">Selecionar Mentoria</label>
          <select 
            className="input-field h-14 bg-surface-3/50 border-border/40 text-base font-medium"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
          >
            <option value="">Selecione a mentoria de destino...</option>
            {groups.map((g: any) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
        </div>

        <div className="pt-8 border-t border-border/20">
          <MentorshipContentForm 
            value={{ status: "published", position: 0, content_type: "lesson", allow_download: true }} 
            onSubmit={(v) => save.mutate(v)} 
            submitting={save.isPending} 
            submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-lg shadow-[#bda86c]/20 font-black uppercase tracking-widest h-14"
          />
        </div>
      </div>
    </div>
  );
}
