import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { upsertExtraAttachment } from "@/lib/admin.functions";
import { type ExtraAttachmentRow } from "@/components/extra-session-forms";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton } from "@/components/admin/admin-form-layout";


const searchSchema = z.object({
  sessionId: z.string().optional(),
  contentId: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/admin/sessao-extra/novo-material")({
  ssr: false,
  validateSearch: (search) => searchSchema.parse(search),
  component: NewExtraMaterialPage,
  head: () => ({
    meta: [
      { title: "Novo material — Sessão Especial" },
      { name: "description", content: "Cadastre um material complementar para uma aula da Sessão Especial." },
      { property: "og:title", content: "Novo material — Sessão Especial" },
      { property: "og:description", content: "Cadastre um material complementar para uma aula da Sessão Especial." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function NewExtraMaterialPage() {
  const initial = Route.useSearch();
  const router = useRouter();
  const queryClient = useQueryClient();
  const upsert = useServerFn(upsertExtraAttachment);
  const [sessionId, setSessionId] = useState(initial.sessionId ?? "");
  const [contentId, setContentId] = useState(initial.contentId ?? "");
  const [form, setForm] = useState<Partial<ExtraAttachmentRow>>({
    title: "",
    drive_url: "",
    kind: "document",
    allow_download: true,
    position: 0,
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["extra-session-admin", "sessions", "options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("extra_sessions").select("id, title").order("position");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ["extra-session-admin", "lessons", "options", sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("extra_session_contents")
        .select("id, title")
        .eq("session_id", sessionId)
        .order("position");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: Boolean(sessionId),
  });

  const save = useMutation({
    mutationFn: () => {
      if (!contentId) throw new Error("Selecione uma aula da Sessão Especial");
      return upsert({ data: {
        content_id: contentId,
        title: form.title ?? "",
        drive_url: form.drive_url ?? "",
        kind: form.kind ?? "document",
        allow_download: form.allow_download ?? true,
        position: form.position ?? 0,
      } });
    },
    onSuccess: () => {
      toast.success("Material criado na Sessão Especial");
      queryClient.invalidateQueries({ queryKey: ["extra-session-admin", "attachments", contentId] });
      router.navigate({ to: "/admin/sessao-extra" });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <AdminFormPage
      title="Novo Material Complementar"
      subtitle="Sessão Especial — adicione PDFs, slides ou documentos."
      backTo="/admin/sessao-extra"
    >
      <AdminFormCard>
        <div className="grid gap-5 sm:grid-cols-2">
          <AdminField label="Sessão">
            <select className="input-field h-12 bg-surface-2 px-4" value={sessionId} onChange={(event) => { setSessionId(event.target.value); setContentId(""); }}>
              <option value="">Selecione uma sessão...</option>
              {sessions.map((session) => <option key={session.id} value={session.id}>{session.title}</option>)}
            </select>
          </AdminField>
          <AdminField label="Aula">
            <select className="input-field h-12 bg-surface-2 px-4" value={contentId} disabled={!sessionId || isLoading} onChange={(event) => setContentId(event.target.value)}>
              <option value="">{!sessionId ? "Selecione uma sessão primeiro" : isLoading ? "Carregando aulas..." : "Selecione uma aula..."}</option>
              {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
            </select>
          </AdminField>
        </div>
        
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6">
          <AdminField label="Título">
            <input required className="input-field h-12 bg-surface-2 px-4" value={form.title ?? ""} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </AdminField>
          
          <AdminField label="Link do Google Drive">
            <input required className="input-field h-12 bg-surface-2 px-4" value={form.drive_url ?? ""} onChange={(event) => setForm({ ...form, drive_url: event.target.value })} placeholder="https://drive.google.com/..." />
          </AdminField>
          
          <div className="grid gap-5 sm:grid-cols-2">
            <AdminField label="Tipo">
              <select className="input-field h-12 bg-surface-2 px-4" value={form.kind ?? "document"} onChange={(event) => setForm({ ...form, kind: event.target.value })}>
                <option value="pdf">PDF</option>
                <option value="presentation">Apresentação</option>
                <option value="document">Documento</option>
                <option value="image">Imagem</option>
                <option value="other">Outro</option>
              </select>
            </AdminField>
            <AdminField label="Posição">
              <input type="number" min={0} className="input-field h-12 bg-surface-2 px-4" value={form.position ?? 0} onChange={(event) => setForm({ ...form, position: Number(event.target.value) })} />
            </AdminField>
          </div>
          
          <div className="flex items-center gap-3 pt-2">
            <input 
              id="allow_download_extra_mat"
              type="checkbox" 
              className="w-4 h-4 rounded border-border/50 bg-surface-3 text-primary focus:ring-primary/20 cursor-pointer" 
              checked={form.allow_download ?? true} 
              onChange={(event) => setForm({ ...form, allow_download: event.target.checked })} 
            /> 
            <label htmlFor="allow_download_extra_mat" className="text-sm font-medium text-muted-foreground select-none cursor-pointer">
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
