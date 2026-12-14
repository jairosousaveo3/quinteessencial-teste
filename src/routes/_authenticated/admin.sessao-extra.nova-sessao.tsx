import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertExtraSession } from "@/lib/admin.functions";
import { ExtraSessionForm } from "@/components/extra-session-forms";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/sessao-extra/nova-sessao")({
  ssr: false,
  component: NovaSessaoExtra,
  head: () => ({ meta: [{ title: "Nova Sessão — Sessão Especial" }] }),
});

function NovaSessaoExtra() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertExtraSession);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      title: input.title ?? "",
      description: input.description ?? "",
      cover_image_url: input.cover_image_url ?? "",
      status: (input.status as "published" | "hidden") ?? "published",
      position: input.position ?? 0,
    } }),
    onSuccess: () => {
      toast.success("Sessão criada");
      qc.invalidateQueries({ queryKey: ["admin", "extra_sessions"] });
      router.navigate({ to: "/admin/sessao-extra" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Nova Sessão Especial"
      subtitle="Organize encontros e eventos especiais fora do currículo principal."
      backTo="/admin/sessao-extra"
    >
      <AdminFormCard>
        <ExtraSessionForm 
          value={{ status: "published", position: 0 }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

