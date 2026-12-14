import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { upsertMentorshipGroup } from "@/lib/admin.functions";
import { MentorshipGroupForm } from "@/components/mentorship-group-forms";

export const Route = createFileRoute("/_authenticated/admin/mentoria-grupo/novo-item")({
  ssr: false,
  component: NovoItemMentoria,
  head: () => ({ meta: [{ title: "Novo Item — Mentoria em Grupo" }] }),
});

function NovoItemMentoria() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const upsert = useServerFn(upsertMentorshipGroup);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      title: input.title ?? "",
      description: input.description ?? "",
      cover_image_url: input.cover_image_url ?? "",
      status: (input.status as "published" | "hidden") ?? "published",
      position: input.position ?? 0,
      duration: input.duration ?? "",
    } }),
    onSuccess: () => {
      toast.success("Item de mentoria criado");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_groups"] });
      navigate({ to: "/admin/mentoria-grupo" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/admin/mentoria-grupo" className="p-2 hover:bg-surface-3 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-black">Novo Item de Mentoria em Grupo</h1>
        </div>

        <div className="surface-card p-6">
          <MentorshipGroupForm 
            value={{ status: "published", position: 0 }} 
            onSubmit={(v) => save.mutate(v)} 
            submitting={save.isPending} 
            submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-black/20"
          />
        </div>
      </div>
    </div>
  );
}
