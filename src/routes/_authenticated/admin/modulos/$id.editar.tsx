import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertModule } from "@/lib/admin.functions";
import { ModuleForm, q, type ModuleRow } from "./route";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/modulos/$id/editar")({
  ssr: false,
  component: EditModule,
  head: () => ({ meta: [{ title: "Editar Módulo" }] }),
});

function EditModule() {
  const { id } = Route.useParams();
  const { data: modules } = useSuspenseQuery(q);
  const module = modules.find((m) => m.id === id);
  
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertModule);

  const save = useMutation({
    mutationFn: (input: Partial<ModuleRow>) => upsert({ data: {
      id: id,
      title: input.title ?? "",
      description: input.description ?? "",
      cover_image_url: input.cover_image_url ?? "",
      status: (input.status as "published" | "hidden") ?? "published",
      position: input.position ?? 0,
    } }),
    onSuccess: () => {
      toast.success("Módulo atualizado");
      qc.invalidateQueries({ queryKey: ["admin", "modules"] });
      router.navigate({ to: "/admin/modulos" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!module) return <div className="p-8 text-center">Módulo não encontrado.</div>;

  return (
    <AdminFormPage
      title="Editar Módulo"
      subtitle={`Editando: ${module.title}`}
      backTo="/admin/modulos"
    >
      <AdminFormCard>
        <ModuleForm 
          value={module} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

