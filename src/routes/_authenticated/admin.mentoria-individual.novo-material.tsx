import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertMentorshipIndividualAttachment } from "@/lib/mentorship-individual.functions";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton } from "@/components/admin/admin-form-layout";

export const Route = createFileRoute("/_authenticated/admin/mentoria-individual/novo-material")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    groupId: (search.groupId as string) || "",
    contentId: (search.contentId as string) || "",
  }),
  component: NovoMaterialMentoriaIndividual,
  head: () => ({ meta: [{ title: "Novo Material — Mentoria Individual" }] }),
});

function NovoMaterialMentoriaIndividual() {
  const { groupId: initialGroupId, contentId: initialContentId } = Route.useSearch();
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertMentorshipIndividualAttachment);

  const [groupId, setGroupId] = useState(initialGroupId || "");
  const [contentId, setContentId] = useState(initialContentId || "");
  const [form, setForm] = useState({
    title: "",
    drive_url: "",
    kind: "document",
    allow_download: true,
    position: 0
  });

  const { data: groups = [] } = useQuery({
    queryKey: ["admin", "mentorship_individual_groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mentorship_individual_groups").select("id, title").order("position");
      if (error) throw new Error(error.message);
      return data || [];
    }
  });

  const { data: contents = [], isLoading: isLoadingContents } = useQuery({
    queryKey: ["admin", "mentorship_individual_contents", groupId],
    queryFn: async () => {
      if (!groupId) return [];
      const { data, error } = await supabase.from("mentorship_individual_contents").select("id, title").eq("group_id", groupId).order("position");
      if (error) throw new Error(error.message);
      return data || [];
    },
    enabled: !!groupId
  });

  const save = useMutation({
    mutationFn: () => {
      if (!contentId) throw new Error("Selecione uma aula");
      return upsert({ data: { 
        content_id: contentId, 
        title: form.title, 
        drive_url: form.drive_url, 
        kind: form.kind as any, 
        allow_download: form.allow_download, 
        position: form.position 
      } });
    },
    onSuccess: () => {
      toast.success("Material adicionado");
      qc.invalidateQueries({ queryKey: ["mentorship-individual-admin", "attachments", contentId] });
      router.navigate({ to: "/admin/mentoria-individual/$id/editar", params: { id: groupId } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Novo Material Complementar"
      subtitle="Mentoria Individual — adicione PDFs, slides ou documentos."
      backTo="/admin/mentoria-individual"
    >
      <AdminFormCard>
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField label="Mentoria">
            <select 
              className="input-field h-12 bg-surface-2 px-4" 
              value={groupId} 
              onChange={(e) => { setGroupId(e.target.value); setContentId(""); }}
            >
              <option value="">Selecione a mentoria...</option>
              {groups.map((g: any) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </AdminField>

          <AdminField label="Aula">
            <select 
              className="input-field h-12 bg-surface-2 px-4" 
              value={contentId} 
              onChange={(e) => setContentId(e.target.value)} 
              disabled={!groupId || isLoadingContents}
            >
              <option value="">{!groupId ? "Selecione a mentoria primeiro" : isLoadingContents ? "Carregando aulas..." : "Selecione a aula de destino..."}</option>
              {contents.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </AdminField>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6">
          <AdminField label="Título">
            <input required className="input-field h-12 bg-surface-2 px-4" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Guia de Implementação PDF" />
          </AdminField>

          <AdminField label="Link do Google Drive">
            <input required className="input-field h-12 bg-surface-2 px-4" value={form.drive_url} onChange={(e) => setForm({ ...form, drive_url: e.target.value })} placeholder="https://drive.google.com/file/d/..." />
          </AdminField>

          <div className="grid gap-5 sm:grid-cols-2">
            <AdminField label="Tipo">
              <select className="input-field h-12 bg-surface-2 px-4" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                <option value="pdf">PDF</option>
                <option value="presentation">Apresentação</option>
                <option value="document">Documento</option>
                <option value="image">Imagem</option>
                <option value="other">Outro</option>
              </select>
            </AdminField>
            
            <AdminField label="Posição">
              <input type="number" min={0} className="input-field h-12 bg-surface-2 px-4" value={form.position} onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} />
            </AdminField>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <input 
              id="allow_download_mentorship_ind"
              type="checkbox" 
              className="w-4 h-4 rounded border-border/50 bg-surface-3 text-primary focus:ring-primary/20 cursor-pointer" 
              checked={form.allow_download} 
              onChange={(e) => setForm({ ...form, allow_download: e.target.checked })} 
            />
            <label htmlFor="allow_download_mentorship_ind" className="text-sm font-medium text-muted-foreground select-none cursor-pointer">
              Permitir download
            </label>
          </div>

          <AdminSubmitButton 
            submitting={save.isPending} 
            label="Adicionar material"
          />
        </form>
      </AdminFormCard>
    </AdminFormPage>
  );
}
