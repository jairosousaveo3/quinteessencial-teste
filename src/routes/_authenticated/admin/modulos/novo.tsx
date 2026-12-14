import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertModule } from "@/lib/admin.functions";
import { ModuleForm, type ModuleRow } from "./route";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/modulos/novo")({
  ssr: false,
  component: NewModule,
  head: () => ({ meta: [{ title: "Novo Módulo" }] }),
});

function NewModule() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertModule);

  const save = useMutation({
    mutationFn: (input: Partial<ModuleRow>) => upsert({ data: {
      title: input.title ?? "",
      description: input.description ?? "",
      cover_image_url: input.cover_image_url ?? "",
      status: (input.status as "published" | "hidden") ?? "published",
      position: input.position ?? 0,
    } }),
    onSuccess: () => {
      toast.success("Módulo criado");
      qc.invalidateQueries({ queryKey: ["admin", "modules"] });
      router.navigate({ to: "/admin/modulos" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage 
      title="Novo Módulo" 
      subtitle="Cadastre um novo módulo para a Área Principal."
      backTo="/admin/modulos"
    >
      <AdminFormCard>
        <ModuleForm 
          value={{ status: "published", position: 0 } as any} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

