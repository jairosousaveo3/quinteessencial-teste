import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertContent } from "@/lib/admin.functions";
import { ContentFormSimple, q, type ContentRow } from "./route";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard, AdminField } from "@/components/admin/admin-form-layout";

export const Route = createFileRoute("/_authenticated/admin/modulos/$id/aulas-nova")({
  ssr: false,
  component: NewLessonPage,
  head: () => ({ meta: [{ title: "Nova Aula" }] }),
});

function NewLessonPage() {
  const { id: initialModuleId } = Route.useParams();
  const [targetModuleId, setTargetModuleId] = useState<string>(initialModuleId);
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertContent);

  const { data: modules = [] } = useSuspenseQuery(q);
  const currentModule = modules.find((m) => m.id === targetModuleId);

  const { data: contents = [] } = useQuery({
    queryKey: ["admin", "contents", targetModuleId],
    queryFn: async () => {
      if (!targetModuleId) return [];
      const { data, error } = await supabase
        .from("contents")
        .select("position")
        .eq("module_id", targetModuleId)
        .order("position", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      return data || [];
    },
    enabled: !!targetModuleId,
  });

  const nextPosition = contents.length > 0 ? (contents[0].position + 1) : 0;

  const save = useMutation({
    mutationFn: (v: Partial<ContentRow>) => {
      if (!targetModuleId) throw new Error("Selecione um módulo de destino");
      return upsert({ data: {
        ...v,
        module_id: targetModuleId,
        title: v.title ?? "",
        drive_url: v.drive_url ?? "",
        content_type: v.content_type ?? "lesson",
        status: v.status ?? "published",
        position: v.position ?? nextPosition,
      } });
    },
    onSuccess: () => {
      toast.success("Aula criada");
      qc.invalidateQueries({ queryKey: ["admin", "contents", targetModuleId] });
      router.navigate({ to: "/admin/modulos" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Nova Aula"
      subtitle="Área Principal — adicione aulas aos módulos."
      backTo="/admin/modulos"
    >
      <AdminFormCard>
        <ContentFormSimple 
          key={targetModuleId}
          value={{ 
            module_id: targetModuleId,
            content_type: "lesson", 
            allow_download: true, 
            status: "published",
            position: nextPosition 
          }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
          targetModuleSelector={
            <AdminField label="Módulo de Destino">
              <select 
                className="input-field h-12 bg-surface-2"
                value={targetModuleId}
                onChange={(e) => setTargetModuleId(e.target.value)}
              >
                <option value="">Selecione um módulo...</option>
                {modules.map(m => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </AdminField>
          }
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}


