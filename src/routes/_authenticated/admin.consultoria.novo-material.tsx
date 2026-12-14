import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertConsultancyAttachment } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/consultoria/novo-material")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    groupId: (search.groupId as string) || "",
    contentId: (search.contentId as string) || "",
  }),
  component: NovoMaterialConsultoria,
  head: () => ({ meta: [{ title: "Novo Material — Consultoria" }] }),
});

function NovoMaterialConsultoria() {
  const { groupId: initialGroupId, contentId: initialContentId } = Route.useSearch();
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertConsultancyAttachment);

  const [groupId, setGroupId] = useState(initialGroupId || "");
  const [contentId, setContentId] = useState(initialContentId || "");
  const [form, setForm] = useState({
    title: "",
    driveUrl: "",
    kind: "document",
    allowDownload: true,
    position: 0
  });

  const { data: groups = [] } = useQuery({
    queryKey: ["admin", "consultancy_groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consultancy_groups" as any).select("id, title").order("position");
      if (error) throw new Error(error.message);
      return (data || []) as any[];
    }
  });


  const { data: contents = [], isLoading: isLoadingContents } = useQuery({
    queryKey: ["admin", "consultancy_contents", groupId],
    queryFn: async () => {
      if (!groupId) return [];
      const { data, error } = await supabase
        .from("consultancy_contents" as any)
        .select("id, title")
        .eq("group_id", groupId)
        .order("position");
      if (error) throw new Error(error.message);
      return (data || []) as any[];

    },
    enabled: !!groupId
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!contentId) throw new Error("Selecione uma aula");
      return upsert({ data: {
        content_id: contentId,
        title: form.title,
        drive_url: form.driveUrl,
        kind: form.kind,
        allow_download: form.allowDownload,
        position: form.position
      } });
    },
    onSuccess: () => {
      toast.success("Material adicionado");
      qc.invalidateQueries({ queryKey: ["consultancy-admin", "attachments", contentId] });
      router.navigate({ to: "/admin/consultoria" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Novo Material Complementar"
      subtitle="Consultoria — adicione PDFs, slides ou documentos."
      backTo="/admin/consultoria"
    >
      <AdminFormCard>
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField label="Item de Consultoria">
            <select className="input-field h-12 bg-surface-2 px-4" value={groupId} onChange={(e) => { setGroupId(e.target.value); setContentId(""); }}>
              <option value="">Selecione um item...</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </AdminField>

          <AdminField label="Aula">
            <select 
              className="input-field h-12 bg-surface-2 px-4" 
              value={contentId} 
              onChange={(e) => setContentId(e.target.value)}
              disabled={!groupId || isLoadingContents}
            >
              <option value="">{!groupId ? "Selecione um item primeiro" : isLoadingContents ? "Carregando aulas..." : "Selecione uma aula..."}</option>
              {contents.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </AdminField>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6">
          <AdminField label="Título">
            <input required className="input-field h-12 bg-surface-2 px-4" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </AdminField>

          <AdminField label="Link do Google Drive">
            <input required className="input-field h-12 bg-surface-2 px-4" value={form.driveUrl} onChange={(e) => setForm({ ...form, driveUrl: e.target.value })} placeholder="https://drive.google.com/..." />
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
              id="allow_download_consultancy"
              type="checkbox" 
              className="w-4 h-4 rounded border-border/50 bg-surface-3 text-primary focus:ring-primary/20 cursor-pointer"
              checked={form.allowDownload} 
              onChange={(e) => setForm({ ...form, allowDownload: e.target.checked })} 
            />
            <label htmlFor="allow_download_consultancy" className="text-sm font-medium text-muted-foreground select-none cursor-pointer">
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


