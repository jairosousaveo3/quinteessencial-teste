import { createFileRoute, Outlet, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, Paperclip } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { upsertContent, deleteContent, deleteAttachment } from "@/lib/admin.functions";
import { processDriveUrl } from "@/lib/drive";
import { CONTENT_TYPE_OPTIONS, contentTypeLabel } from "@/lib/content-types";
import type { Database } from "@/integrations/supabase/types";

import { AdminField, AdminSubmitButton, AdminUploadField } from "@/components/admin/admin-form-layout";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <AdminField label={label}>{children}</AdminField>;
}

export function Modal({ children, title, onClose }: { children: React.ReactNode; title: string; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = "unset"; };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm">
      <div className="surface-card w-full sm:max-w-2xl h-[95vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-4 sm:zoom-in duration-300 rounded-t-3xl sm:rounded-2xl border-border/50">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/50 bg-surface-1/95 backdrop-blur-md p-4 px-6">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-surface-3 transition-colors">
            <Plus size={20} className="rotate-45" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export type ModuleRow = Database["public"]["Tables"]["modules"]["Row"];
export type ContentRow = Database["public"]["Tables"]["contents"]["Row"];
export type AttachmentRow = Database["public"]["Tables"]["content_attachments"]["Row"];
export type BannerRow = Database["public"]["Tables"]["banners"]["Row"];

export const q = queryOptions({
  queryKey: ["admin", "modules"],
  queryFn: async () => {
    const { data, error } = await supabase.from("modules").select("*").order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ModuleRow[];
  },
});

export const Route = createFileRoute("/_authenticated/admin/modulos")({
  ssr: false,
  loader: ({ context }) => {
    (context as { queryClient: import("@tanstack/react-query").QueryClient }).queryClient.ensureQueryData(q);
  },
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Área Principal — Admin" }] }),
});

export function ModuleContentsManager({ moduleId }: { moduleId: string }) {
  const qc = useQueryClient();
  const upsert = useServerFn(upsertContent);
  const del = useServerFn(deleteContent);
  const key = ["admin", "contents", moduleId];

  const { data: contents = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contents")
        .select("*")
        .eq("module_id", moduleId)
        .order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return data as ContentRow[];
    },
  });

  

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Aula excluída");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });


  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Aulas deste módulo</h4>
      </div>

      <div className="grid gap-2">
        {contents.map((c) => (
          <div key={c.id} className="surface-card p-3 flex items-center gap-3 bg-surface-2/50">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{c.title}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                {contentTypeLabel(c.content_type)} · {c.status === "published" ? "Publicado" : "Oculto"}
              </p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Link 
                to="/admin/materiais/novo"
                search={{ moduleId: moduleId, contentId: c.id }}
                className="btn-secondary h-8 px-2 text-xs" 
                title="Materiais"
              >
                <Paperclip size={12} className="text-primary" />
              </Link>
              <Link 
                to="/admin/modulos/$id/aulas/$contentId/editar"
                params={{ id: moduleId, contentId: c.id }}
                className="btn-secondary h-8 px-2 text-xs flex items-center justify-center cursor-pointer"
              >
                <Pencil size={12} />
              </Link>
              <button 
                className="btn-secondary h-8 px-2 text-xs text-destructive"
                onClick={(e) => { 
                  e.preventDefault(); 
                  e.stopPropagation();
                  if(confirm("Excluir aula?")) remove.mutate(c.id); 
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
        {contents.length === 0 && !isLoading && (
          <p className="text-center py-4 text-xs text-muted-foreground">Nenhuma aula cadastrada.</p>
        )}
      </div>


    </div>
  );
}

export function ContentFormSimple({
  value,
  onSubmit,
  submitting,
  submitButtonClassName,
  targetModuleSelector,
}: {
  value: Partial<ContentRow>;
  onSubmit: (v: Partial<ContentRow>) => void;
  submitting: boolean;
  submitButtonClassName?: string;
  targetModuleSelector?: React.ReactNode;
}) {
  const [state, setState] = useState<Partial<ContentRow>>(value);
  const preview = state.drive_url ? processDriveUrl(state.drive_url) : null;
  
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); onSubmit(state); }}>
      {targetModuleSelector}

      <AdminField label="Título">
        <input 
          required 
          className="input-field h-12 bg-surface-2" 
          value={state.title ?? ""} 
          onChange={(e) => setState({ ...state, title: e.target.value })} 
        />
      </AdminField>
      
      <AdminField label="Descrição">
        <textarea 
          rows={3} 
          className="input-field min-h-[100px] py-3 bg-surface-2" 
          value={state.description ?? ""} 
          onChange={(e) => setState({ ...state, description: e.target.value })} 
        />
      </AdminField>
      
      <AdminField label="Link Google Drive">
        <input 
          required 
          className="input-field h-12 bg-surface-2" 
          value={state.drive_url ?? ""} 
          onChange={(e) => setState({ ...state, drive_url: e.target.value })} 
          placeholder="https://drive.google.com/file/d/..." 
        />
        <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1.5 px-1">
          {state.drive_url && (preview ? (
            <span className="text-emerald-500/80">ID detectado</span>
          ) : (
            <span className="text-destructive/80 font-medium">Link inválido ou privado</span>
          ))}
        </p>
      </AdminField>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AdminField label="Tipo">
          <select 
            className="input-field h-12 bg-surface-2" 
            value={state.content_type ?? "lesson"} 
            onChange={(e) => setState({ ...state, content_type: e.target.value as ContentRow["content_type"] })}
          >
            {CONTENT_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Duração">
          <input 
            className="input-field h-12 bg-surface-2" 
            value={state.duration_text ?? ""} 
            onChange={(e) => setState({ ...state, duration_text: e.target.value })} 
            placeholder="ex.: 12min" 
          />
        </AdminField>
      </div>

      <div className="rounded-xl border border-border/50 bg-surface-2/40 p-5 space-y-4">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">Filme complementar (opcional)</p>
        <AdminField label="Filme complementar">
          <input 
            className="input-field h-12 bg-surface-1/50 border-border/30" 
            value={state.movie_url ?? ""} 
            onChange={(e) => setState({ ...state, movie_url: e.target.value })} 
            placeholder="Link do filme"
          />
        </AdminField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AdminField label="Título do filme">
            <input 
              className="input-field h-12 bg-surface-1/50 border-border/30" 
              value={state.movie_title ?? ""} 
              onChange={(e) => setState({ ...state, movie_title: e.target.value })} 
            />
          </AdminField>
          <AdminField label="Observação">
            <input 
              className="input-field h-12 bg-surface-1/50 border-border/30" 
              value={state.movie_note ?? ""} 
              onChange={(e) => setState({ ...state, movie_note: e.target.value })} 
            />
          </AdminField>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AdminField label="Status">
          <select 
            className="input-field h-12 bg-surface-2" 
            value={state.status ?? "published"} 
            onChange={(e) => setState({ ...state, status: e.target.value as "published" | "hidden" })}
          >
            <option value="published">Publicado</option>
            <option value="hidden">Oculto</option>
          </select>
        </AdminField>
        <AdminField label="Posição">
          <input 
            type="number" 
            min={0} 
            className="input-field h-12 bg-surface-2" 
            value={state.position ?? 0} 
            onChange={(e) => setState({ ...state, position: Number(e.target.value) })} 
          />
        </AdminField>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <input 
          id="allow_download"
          type="checkbox" 
          className="w-4 h-4 rounded border-border/50 bg-surface-3 text-primary focus:ring-primary/20 cursor-pointer"
          checked={state.allow_download ?? true} 
          onChange={(e) => setState({ ...state, allow_download: e.target.checked })} 
        />
        <label htmlFor="allow_download" className="text-sm font-medium text-muted-foreground select-none cursor-pointer">
          Permitir download
        </label>
      </div>

      <AdminSubmitButton 
        submitting={submitting} 
        label="Salvar Aula"
        className={submitButtonClassName}
      />
    </form>
  );
}

export function ModuleForm({
  value,
  onSubmit,
  submitting,
  submitButtonClassName,
}: {
  value: Partial<ModuleRow>;
  onSubmit: (v: Partial<ModuleRow>) => void;
  submitting: boolean;
  submitButtonClassName?: string;
}) {
  const [state, setState] = useState<Partial<ModuleRow>>(value);

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(state);
      }}
    >
      <AdminField label="Título">
        <input 
          required 
          className="input-field h-12 bg-surface-2" 
          value={state.title ?? ""} 
          onChange={(e) => setState({ ...state, title: e.target.value })} 
        />
      </AdminField>
      
      <AdminField label="Descrição">
        <textarea 
          rows={4} 
          className="input-field min-h-[120px] py-3 bg-surface-2" 
          value={state.description ?? ""} 
          onChange={(e) => setState({ ...state, description: e.target.value })} 
        />
      </AdminField>
      
      <AdminField label="Imagem de capa">
        <AdminUploadField 
          value={state.cover_image_url ?? ""} 
          onChange={(url) => setState({ ...state, cover_image_url: url })} 
        />
      </AdminField>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AdminField label="Status">
          <select 
            className="input-field h-12 bg-surface-2" 
            value={state.status ?? "published"} 
            onChange={(e) => setState({ ...state, status: e.target.value as "published" | "hidden" })}
          >
            <option value="published">Publicado</option>
            <option value="hidden">Oculto</option>
          </select>
        </AdminField>
        <AdminField label="Posição">
          <input 
            type="number" 
            min={0} 
            className="input-field h-12 bg-surface-2" 
            value={state.position ?? 0} 
            onChange={(e) => setState({ ...state, position: Number(e.target.value) })} 
          />
        </AdminField>
      </div>
      
      <AdminSubmitButton 
        submitting={submitting} 
        label="Salvar Módulo"
        className={submitButtonClassName}
      />
    </form>
  );
}

