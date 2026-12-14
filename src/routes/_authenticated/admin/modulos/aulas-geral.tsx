import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertContent } from "@/lib/admin.functions";
import { ContentFormSimple, q, type ContentRow } from "./route";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard, AdminField } from "@/components/admin/admin-form-layout";

export const Route = createFileRoute("/_authenticated/admin/modulos/aulas-geral")({
  ssr: false,
  component: GeneralContentsPage,
  head: () => ({ meta: [{ title: "Nova Aula" }] }),
});

function GeneralContentsPage() {
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertContent);

  const { data: modules = [] } = useSuspenseQuery(q);
  const societyModules = modules.filter(m => !m.title.includes("Sessão Extraordinária"));

  const { data: contents = [] } = useQuery({
    queryKey: ["admin", "contents", selectedModuleId],
    queryFn: async () => {
      if (!selectedModuleId) return [];
      const { data, error } = await supabase
        .from("contents")
        .select("position")
        .eq("module_id", selectedModuleId)
        .order("position", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      return data || [];
    },
    enabled: !!selectedModuleId,
  });

  const nextPosition = contents.length > 0 ? (contents[0].position + 1) : 0;

  const save = useMutation({
    mutationFn: (v: Partial<ContentRow>) => {
      if (!selectedModuleId) throw new Error("Selecione um módulo de destino");
      return upsert({ data: {
        ...v,
        module_id: selectedModuleId,
        title: v.title ?? "",
        drive_url: v.drive_url ?? "",
        content_type: v.content_type ?? "lesson",
        status: v.status ?? "published",
        position: v.position ?? nextPosition,
      } });
    },
    onSuccess: () => {
      toast.success("Aula criada");
      qc.invalidateQueries({ queryKey: ["admin", "contents", selectedModuleId] });
      router.navigate({ to: "/admin/modulos" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Cadastrar Nova Aula"
      subtitle="Área Principal — adicione aulas aos módulos."
      backTo="/admin/modulos"
    >
      <AdminFormCard>
        <ContentFormSimple 
          key={selectedModuleId}
          value={{ 
            module_id: selectedModuleId,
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
                value={selectedModuleId}
                onChange={(e) => setSelectedModuleId(e.target.value)}
              >
                <option value="">Selecione um módulo...</option>
                {societyModules.map(m => (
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
