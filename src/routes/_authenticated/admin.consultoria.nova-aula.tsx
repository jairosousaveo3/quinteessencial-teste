import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertConsultancyContent } from "@/lib/admin.functions";
import { MentorshipContentForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard, AdminField } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/consultoria/nova-aula")({
  ssr: false,
  component: NovaAulaConsultoria,
  head: () => ({ meta: [{ title: "Nova Aula — Consultoria" }] }),
});

function NovaAulaConsultoria() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertConsultancyContent);
  const [groupId, setGroupId] = useState<string>("");

  const { data: groups = [] } = useQuery({
    queryKey: ["admin", "consultancy_groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consultancy_groups" as any).select("id, title").order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as any[];
    }
  });


  const save = useMutation({
    mutationFn: (input: any) => {
      if (!groupId) throw new Error("Selecione um item de consultoria");
      return upsert({ data: {
        ...input,
        group_id: groupId,
      } });
    },
    onSuccess: () => {
      toast.success("Aula criada");
      qc.invalidateQueries({ queryKey: ["admin", "consultancy_contents", groupId] });
      router.navigate({ to: `/admin/consultoria/${groupId}/editar` });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Nova Aula de Consultoria"
      subtitle="Consultoria — adicione aulas e conteúdos exclusivos."
      backTo="/admin/consultoria"
    >
      <AdminFormCard>
        <AdminField label="Selecionar Item de Consultoria">
          <select 
            className="input-field h-12 bg-surface-2"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
          >
            <option value="">Selecione um item...</option>
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
        </AdminField>

        <MentorshipContentForm 
          value={{ status: "published", position: 0, content_type: "lesson", allow_download: true }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

