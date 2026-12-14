import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { CONTENT_TYPE_OPTIONS } from "@/lib/content-types";
import { processDriveUrl, toDisplayImageUrl } from "@/lib/drive";

// We'll map these to the new consultancy tables
export type ConsultancyGroupRow = any;
export type ConsultancyContentRow = any;
export type ConsultancyAttachmentRow = any;

export function ConsultancyField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

export function ConsultancyGroupForm({ value, onSubmit, submitting, submitButtonClassName }: {
  value: Partial<ConsultancyGroupRow>;
  onSubmit: (value: Partial<ConsultancyGroupRow>) => void;
  submitting: boolean;
  submitButtonClassName?: string;
}) {

  const [state, setState] = useState(value);
  const [uploading, setUploading] = useState(false);
  const preview = toDisplayImageUrl(state.cover_image_url);

  async function uploadCover(file: File) {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `consultancy-groups/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("module-covers").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
      if (error) throw error;
      const storedValue = `storage://module-covers/${path}`;
      setState((current) => ({ ...current, cover_image_url: storedValue }));
      toast.success("Imagem enviada");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); onSubmit(state); }}>
      <ConsultancyField label="Título">
        <input required className="input-field" value={state.title ?? ""} onChange={(event) => setState({ ...state, title: event.target.value })} />
      </ConsultancyField>
      <ConsultancyField label="Descrição">
        <textarea rows={4} className="input-field py-3" value={state.description ?? ""} onChange={(event) => setState({ ...state, description: event.target.value })} />
      </ConsultancyField>
      <ConsultancyField label="Imagem de capa">
        <div className="space-y-3">
          {preview && <img src={preview} alt="Prévia da capa da mentoria" className="aspect-video w-full rounded-lg object-cover" referrerPolicy="no-referrer" />}
          <label className="btn-secondary cursor-pointer justify-center">
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {uploading ? "Enviando..." : "Enviar imagem"}
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadCover(file);
              event.target.value = "";
            }} />
          </label>
        </div>
      </ConsultancyField>
      <div className="grid gap-4 sm:grid-cols-2">
        <ConsultancyField label="Status">
          <select className="input-field" value={state.status ?? "published"} onChange={(event) => setState({ ...state, status: event.target.value })}>
            <option value="published">Publicado</option>
            <option value="hidden">Oculto</option>
          </select>
        </ConsultancyField>
        <ConsultancyField label="Posição">
          <input type="number" min={0} className="input-field" value={state.position ?? 0} onChange={(event) => setState({ ...state, position: Number(event.target.value) })} />
        </ConsultancyField>
      </div>
      <button type="submit" disabled={submitting || uploading} className={`btn-primary w-full ${submitButtonClassName || ""}`}>
        {submitting && <Loader2 size={16} className="animate-spin" />} Salvar item
      </button>
    </form>
  );
}

export function ConsultancyContentForm({ value, onSubmit, submitting, submitButtonClassName }: {
  value: Partial<ConsultancyContentRow>;
  onSubmit: (value: Partial<ConsultancyContentRow>) => void;
  submitting: boolean;
  submitButtonClassName?: string;
}) {

  const [state, setState] = useState(value);
  const preview = state.drive_url ? processDriveUrl(state.drive_url) : null;
  return (
    <form className="space-y-6" onSubmit={(event) => { event.preventDefault(); onSubmit(state); }}>
      <ConsultancyField label="Título">
        <input required className="input-field h-12" value={state.title ?? ""} onChange={(event) => setState({ ...state, title: event.target.value })} />
      </ConsultancyField>
      <ConsultancyField label="Descrição">
        <textarea rows={3} className="input-field py-3" value={state.description ?? ""} onChange={(event) => setState({ ...state, description: event.target.value })} />
      </ConsultancyField>
      <ConsultancyField label="Link do Google Drive">
        <input required className="input-field h-12" value={state.drive_url ?? ""} onChange={(event) => setState({ ...state, drive_url: event.target.value })} placeholder="https://drive.google.com/file/d/..." />
        {state.drive_url && <p className={`text-xs ${preview ? "text-primary" : "text-destructive"}`}>{preview ? "Link reconhecido" : "Link inválido ou privado"}</p>}
      </ConsultancyField>
      <div className="grid gap-4 sm:grid-cols-2">
        <ConsultancyField label="Tipo">
          <select className="input-field h-12" value={state.content_type ?? "lesson"} onChange={(event) => setState({ ...state, content_type: event.target.value })}>
            {CONTENT_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </ConsultancyField>
        <ConsultancyField label="Duração">
          <input className="input-field h-12" value={state.duration_text ?? ""} onChange={(event) => setState({ ...state, duration_text: event.target.value })} placeholder="ex.: 12min" />
        </ConsultancyField>
      </div>
      <div className="space-y-4 rounded-lg border border-border bg-surface-2/40 p-5">
        <p className="text-xs font-bold uppercase text-muted-foreground">Filme complementar (opcional)</p>
        <ConsultancyField label="Link do filme"><input className="input-field" value={state.movie_url ?? ""} onChange={(event) => setState({ ...state, movie_url: event.target.value })} /></ConsultancyField>
        <div className="grid gap-4 sm:grid-cols-2">
          <ConsultancyField label="Título do filme"><input className="input-field" value={state.movie_title ?? ""} onChange={(event) => setState({ ...state, movie_title: event.target.value })} /></ConsultancyField>
          <ConsultancyField label="Observação"><input className="input-field" value={state.movie_note ?? ""} onChange={(event) => setState({ ...state, movie_note: event.target.value })} /></ConsultancyField>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ConsultancyField label="Status">
          <select className="input-field h-12" value={state.status ?? "published"} onChange={(event) => setState({ ...state, status: event.target.value })}>
            <option value="published">Publicado</option><option value="hidden">Oculto</option>
          </select>
        </ConsultancyField>
        <ConsultancyField label="Posição"><input type="number" min={0} className="input-field h-12" value={state.position ?? 0} onChange={(event) => setState({ ...state, position: Number(event.target.value) })} /></ConsultancyField>
      </div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={state.allow_download ?? true} onChange={(event) => setState({ ...state, allow_download: event.target.checked })} /> Permitir download</label>
      <button type="submit" disabled={submitting} className={`btn-indigo w-full h-12 ${submitButtonClassName || ""}`}>
        {submitting && <Loader2 size={16} className="animate-spin" />} Salvar aula
      </button>
    </form>
  );
}
