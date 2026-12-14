import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft, Plus, Loader2 } from "lucide-react";
import { upsertMentorshipContent } from "@/lib/admin.functions";
import { MentorshipContentForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/mentoria-grupo/nova-aula")({
  ssr: false,
  component: NovaAulaMentoria,
  head: () => ({ meta: [{ title: "Nova Aula — Mentoria em Grupo" }] }),
});

function NovaAulaMentoria() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertMentorshipContent);
  const [groupId, setGroupId] = useState<string>("");

  const { data: groups = [] } = useQuery({
    queryKey: ["admin", "mentorship_groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mentorship_groups").select("id, title").order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as any[];
    }
  });

  const save = useMutation({
    mutationFn: (input: any) => {
      if (!groupId) throw new Error("Selecione um item de mentoria");
      return upsert({ data: {
        ...input,
        group_id: groupId,
      } });
    },
    onSuccess: () => {
      toast.success("Aula criada");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_contents", groupId] });
      router.navigate({ to: `/admin/mentoria-grupo/${groupId}/editar` });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/admin/mentoria-grupo" className="btn-secondary p-2 rounded-full">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold">Nova Aula de Mentoria</h1>
      </div>

      <div className="surface-card p-6 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#bda86c]/10 text-[#bda86c]">
              <Plus size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Adicionar Aula</h2>
              <p className="text-xs text-muted-foreground">Mentoria em Grupo — adicione aulas exclusivas.</p>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Selecionar Item de Mentoria</label>
          <select 
            className="input-field bg-surface-2 border-border/40 focus:border-primary/50 h-12"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
          >
            <option value="">Selecione um item...</option>
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
        </div>

        <MentorshipContentForm 
          value={{ status: "published", position: 0, content_type: "lesson", allow_download: true }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
          submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-black/20 font-bold"
        />
      </div>
    </div>
  );
}
