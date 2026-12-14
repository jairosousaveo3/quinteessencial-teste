import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft, Paperclip, Loader2 } from "lucide-react";
import { upsertAttachment } from "@/lib/admin.functions";
import { q, type AttachmentRow, type ContentRow, type ModuleRow } from "@/routes/_authenticated/admin/modulos/route";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton } from "@/components/admin/admin-form-layout";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const searchSchema = z.object({
  moduleId: z.string().optional(),
  contentId: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/admin/materiais/novo")({
  ssr: false,
  validateSearch: (search) => searchSchema.parse(search),
  component: NewAttachmentPage,
  head: () => ({ meta: [{ title: "Novo Material" }] }),
});

function NewAttachmentPage() {
  const { moduleId, contentId } = Route.useSearch();
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertAttachment);

  const { data: modules = [] } = useSuspenseQuery(q);
  const societyModules = modules.filter(m => !m.title.includes("Sessão Extraordinária"));
  
  const [selectedModuleId, setSelectedModuleId] = useState<string>(moduleId || "");
  const [selectedContentId, setSelectedContentId] = useState<string>(contentId || "");

  const { data: contents = [], isLoading: isLoadingContents } = useQuery({
    queryKey: ["admin", "contents", selectedModuleId],
    queryFn: async () => {
      if (!selectedModuleId) return [];
      const { data, error } = await supabase
        .from("contents")
        .select("*")
        .eq("module_id", selectedModuleId)
        .order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return data as any[];
    },
    enabled: !!selectedModuleId,
  });

  const [form, setForm] = useState<Partial<AttachmentRow>>({
    title: "",
    drive_url: "",
    kind: "document",
    allow_download: true,
    position: 0,
  });

  const save = useMutation({
    mutationFn: (v: Partial<AttachmentRow>) => {
      if (!selectedContentId) throw new Error("Selecione uma aula");
      return upsert({ data: {
        content_id: selectedContentId,
        title: v.title ?? "",
        drive_url: v.drive_url ?? "",
        kind: (v.kind as any) ?? "document",
        allow_download: v.allow_download ?? true,
        position: v.position ?? 0,
      } as any });
    },
    onSuccess: () => {
      toast.success("Material criado com sucesso");
      qc.invalidateQueries({ queryKey: ["admin", "attachments", selectedContentId] });
      router.navigate({ to: "/admin/modulos" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Novo Material Complementar"
      subtitle="Área Principal — adicione PDFs, slides ou documentos."
      backTo="/admin/modulos"
    >
      <AdminFormCard>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <AdminField label="Módulo">
            <select 
              className="input-field h-12 bg-surface-2 px-4"
              value={selectedModuleId}
              onChange={(e) => {
                setSelectedModuleId(e.target.value);
                setSelectedContentId("");
              }}
            >
              <option value="">Selecione um módulo...</option>
              {societyModules.map((m) => (
                <option key={m.id} value={m.id}>{m.title}</option>
              ))}
            </select>
          </AdminField>

          <AdminField label="Aula">
            <select 
              className="input-field h-12 bg-surface-2 px-4 disabled:opacity-50"
              value={selectedContentId}
              disabled={!selectedModuleId || isLoadingContents}
              onChange={(e) => setSelectedContentId(e.target.value)}
            >
              <option value="">
                {!selectedModuleId 
                  ? "Selecione um módulo primeiro" 
                  : isLoadingContents 
                    ? "Carregando aulas..." 
                    : "Selecione uma aula..."}
              </option>
              {contents.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </AdminField>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); save.mutate(form); }} className="space-y-6">
          <AdminField label="Título">
            <input 
              required
              className="input-field h-12 bg-surface-2 px-4" 
              placeholder="ex.: Slides da aula"
              value={form.title} 
              onChange={(e) => setForm({ ...form, title: e.target.value })} 
            />
          </AdminField>

          <AdminField label="Link do Google Drive">
            <input 
              required
              className="input-field h-12 bg-surface-2 px-4" 
              placeholder="https://drive.google.com/..."
              value={form.drive_url} 
              onChange={(e) => setForm({ ...form, drive_url: e.target.value })} 
            />
          </AdminField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <AdminField label="Tipo">
              <select 
                className="input-field h-12 bg-surface-2 px-4"
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as any })}
              >
                <option value="pdf">PDF</option>
                <option value="presentation">Apresentação</option>
                <option value="document">Documento</option>
                <option value="image">Imagem</option>
                <option value="other">Outros</option>
              </select>
            </AdminField>

            <AdminField label="Posição">
              <input 
                type="number"
                min={0}
                className="input-field h-12 bg-surface-2 px-4" 
                value={form.position} 
                onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} 
              />
            </AdminField>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <input 
              id="allow_download_material"
              type="checkbox" 
              className="w-4 h-4 rounded border-border/50 bg-surface-3 text-primary focus:ring-primary/20 cursor-pointer"
              checked={form.allow_download} 
              onChange={(e) => setForm({ ...form, allow_download: e.target.checked })} 
            />
            <label htmlFor="allow_download_material" className="text-sm font-medium text-muted-foreground select-none cursor-pointer">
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


