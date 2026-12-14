import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertConsultancyGroup } from "@/lib/admin.functions";
import { MentorshipGroupForm } from "@/components/mentorship-group-forms";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/consultoria/novo-item")({
  ssr: false,
  component: NovoItemConsultoria,
  head: () => ({ meta: [{ title: "Novo Item — Consultoria" }] }),
});

function NovoItemConsultoria() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const upsert = useServerFn(upsertConsultancyGroup);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      title: input.title ?? "",
      description: input.description ?? "",
      cover_image_url: input.cover_image_url ?? "",
      status: (input.status as "published" | "hidden") ?? "published",
      position: input.position ?? 0,
      price: input.price ?? "",
      duration: input.duration ?? "",
      instructor: input.instructor ?? "",
    } }),
    onSuccess: () => {
      toast.success("Item de consultoria criado");
      qc.invalidateQueries({ queryKey: ["admin", "consultancy_groups"] });
      navigate({ to: "/admin/consultoria" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Nova Consultoria"
      subtitle="Exclusivo da Consultoria"
      backTo="/admin/consultoria"
    >
      <AdminFormCard>
        <MentorshipGroupForm 
          value={{ status: "published", position: 0 }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

