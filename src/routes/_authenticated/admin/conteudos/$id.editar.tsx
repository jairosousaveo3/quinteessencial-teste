import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { upsertContent } from "@/lib/admin.functions";
import { CONTENT_TYPE_OPTIONS } from "@/lib/content-types";
import { processDriveUrl } from "@/lib/drive";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton } from "@/components/admin/admin-form-layout";
import type { Database } from "@/integrations/supabase/types";

type ContentRow = Database["public"]["Tables"]["contents"]["Row"];
type ModuleRow = Database["public"]["Tables"]["modules"]["Row"];

const q = queryOptions({
  queryKey: ["admin", "modules-only"],
  queryFn: async () => {
    const { data, error } = await supabase.from("modules").select("*").order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return data as ModuleRow[];
  },
});

export const Route = createFileRoute("/_authenticated/admin/conteudos/$id/editar")({
  ssr: false,
  loader: ({ context }) => {
    (context as { queryClient: import("@tanstack/react-query").QueryClient }).queryClient.ensureQueryData(q);
  },
  component: EditContentPage,
});

function EditContentPage() {
  const { id } = Route.useParams();
  const modules = useSuspenseQuery(q).data;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const upsert = useServerFn(upsertContent);

  const { data: content, isLoading } = useQuery({
    queryKey: ["admin", "content", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contents").select("*").eq("id", id).single();
      if (error) throw new Error(error.message);
      return data as ContentRow;
    },
  });

  const [state, setState] = useState<Partial<ContentRow> | null>(null);

  useEffect(() => {
    if (content) {
      setState(content);
    }
  }, [content]);

  const save = useMutation({
    mutationFn: (v: Partial<ContentRow>) => upsert({ data: {
      id: v.id,
      module_id: v.module_id!,
      title: v.title ?? "",
      description: v.description ?? "",
      drive_url: v.drive_url ?? "",
      content_type: (v.content_type as any) ?? "lesson",
      duration_text: v.duration_text ?? "",
      movie_url: v.movie_url ?? "",
      movie_title: v.movie_title ?? "",
      movie_note: v.movie_note ?? "",
      allow_download: v.allow_download ?? true,
      status: (v.status as any) ?? "published",
      position: v.position ?? 0,
    } }),
    onSuccess: () => {
      toast.success("Conteúdo atualizado");
      qc.invalidateQueries({ queryKey: ["admin", "contents-with-modules"] });
      qc.invalidateQueries({ queryKey: ["admin", "content", id] });
      navigate({ to: "/admin/conteudos" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !state) {
    return (
      <div className="flex h-[200px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const preview = state.drive_url ? processDriveUrl(state.drive_url) : null;

  return (
    <AdminFormPage backTo="/admin/conteudos" title="Editar Item" subtitle={`Editando: ${state.title}`}>
      <AdminFormCard>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(state); }}>
          <AdminField label="Módulo de Destino">
            <select required className="input-field" value={state.module_id ?? ""} onChange={(e) => setState({ ...state, module_id: e.target.value })}>
              <option value="" disabled>Selecione…</option>
              {modules.map((m) => (<option key={m.id} value={m.id}>{m.title}</option>))}
            </select>
          </AdminField>
          
          <AdminField label="Título">
            <input required className="input-field" value={state.title ?? ""} onChange={(e) => setState({ ...state, title: e.target.value })} />
          </AdminField>
          
          <AdminField label="Descrição">
            <textarea rows={3} className="input-field" value={state.description ?? ""} onChange={(e) => setState({ ...state, description: e.target.value })} />
          </AdminField>
          
          <AdminField label="Link do Google Drive">
            <input required className="input-field" value={state.drive_url ?? ""} onChange={(e) => setState({ ...state, drive_url: e.target.value })} placeholder="https://drive.google.com/..." />
            {state.drive_url && (
              <p className="text-xs text-muted-foreground mt-1">
                {preview ? `ID detectado: ${preview.fileId}` : "Link inválido ou ID não detectado."}
              </p>
            )}
          </AdminField>

          <div className="grid grid-cols-2 gap-3">
            <AdminField label="Tipo">
              <select className="input-field" value={state.content_type ?? "lesson"} onChange={(e) => setState({ ...state, content_type: e.target.value as any })}>
                {CONTENT_TYPE_OPTIONS.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
              </select>
            </AdminField>
            <AdminField label="Duração (opcional)">
              <input className="input-field" value={state.duration_text ?? ""} onChange={(e) => setState({ ...state, duration_text: e.target.value })} placeholder="ex.: 12min" />
            </AdminField>
          </div>

          <div className="rounded-xl border border-border bg-surface-2 p-3 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Filme complementar (opcional)</p>
            <AdminField label="Link do filme">
              <input className="input-field" value={state.movie_url ?? ""} onChange={(e) => setState({ ...state, movie_url: e.target.value })} placeholder="YouTube, Loom, etc." />
            </AdminField>
            <div className="grid grid-cols-2 gap-3">
              <AdminField label="Título do filme">
                <input className="input-field" value={state.movie_title ?? ""} onChange={(e) => setState({ ...state, movie_title: e.target.value })} />
              </AdminField>
              <AdminField label="Observação">
                <input className="input-field" value={state.movie_note ?? ""} onChange={(e) => setState({ ...state, movie_note: e.target.value })} />
              </AdminField>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <AdminField label="Status">
              <select className="input-field" value={state.status ?? "published"} onChange={(e) => setState({ ...state, status: e.target.value as any })}>
                <option value="published">Publicado</option>
                <option value="hidden">Oculto</option>
              </select>
            </AdminField>
            <AdminField label="Posição">
              <input type="number" min={0} className="input-field" value={state.position ?? 0} onChange={(e) => setState({ ...state, position: Number(e.target.value) })} />
            </AdminField>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={state.allow_download ?? true} onChange={(e) => setState({ ...state, allow_download: e.target.checked })} />
            <span className="text-xs font-medium">Permitir download pelo membro</span>
          </label>

          <AdminSubmitButton submitting={save.isPending} label="Salvar Alterações" />
        </form>
      </AdminFormCard>
    </AdminFormPage>
  );
}
