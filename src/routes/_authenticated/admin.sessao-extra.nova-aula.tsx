import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertExtraContent } from "@/lib/admin.functions";
import { ExtraContentForm } from "@/components/extra-session-forms";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard, AdminField } from "@/components/admin/admin-form-layout";

import { z } from "zod";

const searchSchema = z.object({
  sessionId: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/admin/sessao-extra/nova-aula")({
  ssr: false,
  validateSearch: (search) => searchSchema.parse(search),
  component: NovaAulaExtra,
  head: () => ({ meta: [{ title: "Nova Aula — Sessão Especial" }] }),
});

function NovaAulaExtra() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertExtraContent);
  const initial = Route.useSearch() as { sessionId?: string };
  const [sessionId, setSessionId] = useState<string>(initial.sessionId ?? "");

  const { data: sessions = [] } = useQuery({
    queryKey: ["admin", "extra_sessions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("extra_sessions").select("id, title").order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return data;
    }
  });

  const save = useMutation({
    mutationFn: (input: any) => {
      if (!sessionId) throw new Error("Selecione uma sessão");
      return upsert({ data: {
        ...input,
        session_id: sessionId,
      } });
    },
    onSuccess: () => {
      toast.success("Aula criada");
      qc.invalidateQueries({ queryKey: ["admin", "extra_contents", sessionId] });
      router.navigate({ to: "/admin/sessao-extra" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Nova Aula Extra"
      subtitle="Sessão Especial — adicione aulas e conteúdos."
      backTo="/admin/sessao-extra"
    >
      <AdminFormCard>
        <AdminField label="Selecionar Sessão">
          <select 
            className="input-field h-12 bg-surface-2"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          >
            <option value="">Selecione uma sessão...</option>
            {sessions.map(s => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
        </AdminField>

        <ExtraContentForm 
          value={{ status: "published", position: 0, content_type: "lesson", allow_download: true }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

