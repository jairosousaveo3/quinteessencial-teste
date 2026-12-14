import { useState } from "react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { CONTENT_TYPE_OPTIONS } from "@/lib/content-types";
import { processDriveUrl } from "@/lib/drive";
import { AdminField, AdminSubmitButton, AdminUploadField } from "./admin/admin-form-layout";

// We'll map these to the new mentorship tables
export type MentorshipGroupRow = Database["public"]["Tables"]["consultancy_groups"]["Row"] & {
  price?: string | null;
  duration?: string | null;
  instructor?: string | null;
};
export type MentorshipContentRow = Database["public"]["Tables"]["consultancy_contents"]["Row"];
export type MentorshipAttachmentRow = Database["public"]["Tables"]["consultancy_attachments"]["Row"];

export function MentorshipField({ label, children }: { label: string; children: React.ReactNode }) {
  return <AdminField label={label}>{children}</AdminField>;
}


export function MentorshipGroupForm({ value, onSubmit, submitting, submitButtonClassName }: {
  value: Partial<MentorshipGroupRow>;
  onSubmit: (value: Partial<MentorshipGroupRow>) => void;
  submitting: boolean;
  submitButtonClassName?: string;
}) {

  const [state, setState] = useState(value);

  return (
    <form className="space-y-6" onSubmit={(event) => { event.preventDefault(); onSubmit(state); }}>
      <AdminField label="Título">
        <input 
          required 
          className="input-field h-12 bg-surface-2" 
          value={state.title ?? ""} 
          onChange={(event) => setState({ ...state, title: event.target.value })} 
        />
      </AdminField>
      
      <AdminField label="Descrição">
        <textarea 
          rows={4} 
          className="input-field min-h-[120px] py-3 bg-surface-2" 
          value={state.description ?? ""} 
          onChange={(event) => setState({ ...state, description: event.target.value })} 
        />
      </AdminField>
      
      <AdminField label="Imagem de capa">
        <AdminUploadField 
          value={state.cover_image_url ?? ""} 
          onChange={(url) => setState({ ...state, cover_image_url: url })} 
        />
      </AdminField>
      
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Status">
          <select 
            className="input-field h-12 bg-surface-2" 
            value={state.status ?? "published"} 
            onChange={(event) => setState({ ...state, status: event.target.value as any })}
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
            onChange={(event) => setState({ ...state, position: Number(event.target.value) })} 
          />
        </AdminField>
      </div>
      
      <div className="grid gap-4 sm:grid-cols-3">
        <AdminField label="Preço">
          <input 
            className="input-field h-12 bg-surface-2" 
            value={state.price ?? ""} 
            onChange={(event) => setState({ ...state, price: event.target.value })} 
            placeholder="Ex: R$ 4.997" 
          />
        </AdminField>
        <AdminField label="Duração">
          <input 
            className="input-field h-12 bg-surface-2" 
            value={state.duration ?? ""} 
            onChange={(event) => setState({ ...state, duration: event.target.value })} 
            placeholder="Ex: 6 meses" 
          />
        </AdminField>
        <AdminField label="Instrutor">
          <input 
            className="input-field h-12 bg-surface-2" 
            value={state.instructor ?? ""} 
            onChange={(event) => setState({ ...state, instructor: event.target.value })} 
            placeholder="Nome do mentor" 
          />
        </AdminField>
      </div>
      
      <AdminSubmitButton 
        submitting={submitting} 
        label="Salvar item"
        className={submitButtonClassName}
      />
    </form>
  );
}


export function MentorshipContentForm({ value, onSubmit, submitting, submitButtonClassName }: {
  value: Partial<MentorshipContentRow>;
  onSubmit: (value: Partial<MentorshipContentRow>) => void;
  submitting: boolean;
  submitButtonClassName?: string;
}) {

  const [state, setState] = useState(value);
  const preview = state.drive_url ? processDriveUrl(state.drive_url) : null;
  return (
    <form className="space-y-6" onSubmit={(event) => { event.preventDefault(); onSubmit(state); }}>
      <AdminField label="Título">
        <input required className="input-field h-12 bg-surface-2" value={state.title ?? ""} onChange={(event) => setState({ ...state, title: event.target.value })} />
      </AdminField>
      
      <AdminField label="Descrição">
        <textarea rows={3} className="input-field min-h-[100px] py-3 bg-surface-2" value={state.description ?? ""} onChange={(event) => setState({ ...state, description: event.target.value })} />
      </AdminField>
      
      <AdminField label="Link do Google Drive">
        <input required className="input-field h-12 bg-surface-2" value={state.drive_url ?? ""} onChange={(event) => setState({ ...state, drive_url: event.target.value })} placeholder="https://drive.google.com/file/d/..." />
        <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1.5 px-1">
          {state.drive_url && (preview ? (
            <span className="text-emerald-500/80">ID detectado</span>
          ) : (
            <span className="text-destructive/80 font-medium">Link inválido ou privado</span>
          ))}
        </p>
      </AdminField>
      
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Tipo">
          <select className="input-field h-12 bg-surface-2" value={state.content_type ?? "lesson"} onChange={(event) => setState({ ...state, content_type: event.target.value as any })}>
            {CONTENT_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </AdminField>
        <AdminField label="Duração">
          <input className="input-field h-12 bg-surface-2" value={state.duration_text ?? ""} onChange={(event) => setState({ ...state, duration_text: event.target.value })} placeholder="ex.: 12min" />
        </AdminField>
      </div>
      
      <div className="space-y-4 rounded-xl border border-border/50 bg-surface-2/40 p-5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">Filme complementar (opcional)</p>
        <AdminField label="Link do filme"><input className="input-field h-12 bg-surface-1/50 border-border/30" value={state.movie_url ?? ""} onChange={(event) => setState({ ...state, movie_url: event.target.value })} /></AdminField>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Título do filme"><input className="input-field h-12 bg-surface-1/50 border-border/30" value={state.movie_title ?? ""} onChange={(event) => setState({ ...state, movie_title: event.target.value })} /></AdminField>
          <AdminField label="Observação"><input className="input-field h-12 bg-surface-1/50 border-border/30" value={state.movie_note ?? ""} onChange={(event) => setState({ ...state, movie_note: event.target.value })} /></AdminField>
        </div>
      </div>
      
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Status">
          <select className="input-field h-12 bg-surface-2" value={state.status ?? "published"} onChange={(event) => setState({ ...state, status: event.target.value as any })}>
            <option value="published">Publicado</option>
            <option value="hidden">Oculto</option>
          </select>
        </AdminField>
        <AdminField label="Posição">
          <input type="number" min={0} className="input-field h-12 bg-surface-2" value={state.position ?? 0} onChange={(event) => setState({ ...state, position: Number(event.target.value) })} />
        </AdminField>
      </div>
      
      <div className="flex items-center gap-3 pt-2">
        <input 
          id="allow_download_mentorship"
          type="checkbox" 
          className="w-4 h-4 rounded border-border/50 bg-surface-3 text-primary focus:ring-primary/20 cursor-pointer"
          checked={state.allow_download ?? true} 
          onChange={(event) => setState({ ...state, allow_download: event.target.checked })} 
        />
        <label htmlFor="allow_download_mentorship" className="text-sm font-medium text-muted-foreground select-none cursor-pointer">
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

