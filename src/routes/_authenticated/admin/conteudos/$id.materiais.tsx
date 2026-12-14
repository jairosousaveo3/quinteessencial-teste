import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Paperclip, ExternalLink, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { upsertAttachment, deleteAttachment } from "@/lib/admin.functions";
import { processDriveUrl } from "@/lib/drive";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton } from "@/components/admin/admin-form-layout";
import type { Database } from "@/integrations/supabase/types";

type AttachmentRow = Database["public"]["Tables"]["content_attachments"]["Row"];

export const Route = createFileRoute("/_authenticated/admin/conteudos/$id/materiais")({
  ssr: false,
  component: MaterialsPage,
});

function MaterialsPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const upsert = useServerFn(upsertAttachment);
  const del = useServerFn(deleteAttachment);
  
  const { data: content } = useQuery({
    queryKey: ["admin", "content", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contents").select("title").eq("id", id).single();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const key = ["admin", "attachments", id];
  const { data: items = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("content_attachments")
        .select("*")
        .eq("content_id", id)
        .order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as AttachmentRow[];
    },
  });

  const [form, setForm] = useState<{ title: string; drive_url: string; kind: AttachmentRow["kind"]; allow_download: boolean }>({
    title: "",
    drive_url: "",
    kind: "pdf",
    allow_download: true,
  });

  const add = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          content_id: id,
          title: form.title,
          drive_url: form.drive_url,
          kind: form.kind as any,
          allow_download: form.allow_download,
          position: items.length,
        },
      }),
    onSuccess: () => {
      toast.success("Material adicionado");
      setForm({ title: "", drive_url: "", kind: "pdf", allow_download: true });
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (aid: string) => del({ data: { id: aid } }),
    onSuccess: () => {
      toast.success("Material removido");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const preview = form.drive_url ? processDriveUrl(form.drive_url) : null;

  return (
    <AdminFormPage backTo="/admin/conteudos" title="Materiais" subtitle={`Gerenciando materiais de: ${content?.title ?? "..."}`}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lista de Materiais Existentes */}
        <AdminFormCard className="h-full">
          <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">Materiais Atuais</h4>
          {isLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          )}
          {!isLoading && items.length === 0 && (
            <div className="py-8 text-center border-2 border-dashed border-border/40 rounded-xl">
              <p className="text-sm text-muted-foreground">Nenhum material anexado ainda.</p>
            </div>
          )}
          <ul className="space-y-3">
            {items.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2 p-3 group hover:border-primary/30 transition-all">
                <div className="h-9 w-9 rounded-lg bg-surface-3 flex items-center justify-center shrink-0">
                  <Paperclip size={18} className="text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{a.title}</p>
                  <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-0.5">
                    {a.kind} {a.allow_download ? "• DOWNLOAD" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a href={a.drive_url} target="_blank" rel="noopener noreferrer" className="btn-secondary h-8 w-8 p-0 flex items-center justify-center">
                    <ExternalLink size={14} />
                  </a>
                  <button
                    className="btn-secondary h-8 w-8 p-0 flex items-center justify-center text-destructive hover:bg-destructive/10 border-destructive/20"
                    onClick={() => { if (confirm("Remover este material?")) remove.mutate(a.id); }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </AdminFormCard>

        {/* Formulário de Adição */}
        <AdminFormCard className="h-fit">
          <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">Adicionar Novo Material</h4>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.title.trim() || !form.drive_url.trim()) return;
              add.mutate();
            }}
          >
            <AdminField label="Título do Material">
              <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="ex.: Slides da aula" />
            </AdminField>
            
            <AdminField label="Link do Google Drive">
              <input required className="input-field" value={form.drive_url} onChange={(e) => setForm({ ...form, drive_url: e.target.value })} placeholder="https://drive.google.com/..." />
              {form.drive_url && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  {preview ? `ID detectado: ${preview.fileId}` : "Link inválido ou ID não detectado."}
                </p>
              )}
            </AdminField>

            <div className="grid grid-cols-2 gap-3">
              <AdminField label="Tipo">
                <select className="input-field" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as any })}>
                  <option value="pdf">PDF</option>
                  <option value="presentation">Apresentação</option>
                  <option value="document">Documento</option>
                  <option value="image">Imagem</option>
                  <option value="other">Outro</option>
                </select>
              </AdminField>
              <div className="flex items-center pt-6">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.allow_download} onChange={(e) => setForm({ ...form, allow_download: e.target.checked })} />
                  <span className="text-xs font-medium">Permitir download</span>
                </label>
              </div>
            </div>

            <AdminSubmitButton submitting={add.isPending} label="Adicionar Material" />
          </form>
        </AdminFormCard>
      </div>
    </AdminFormPage>
  );
}
