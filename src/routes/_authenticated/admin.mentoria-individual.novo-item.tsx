import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { upsertMentorshipIndividualGroup } from "@/lib/mentorship-individual.functions";
import { MentorshipGroupForm } from "@/components/mentorship-group-forms";

export const Route = createFileRoute("/_authenticated/admin/mentoria-individual/novo-item")({
  ssr: false,
  component: NovoItemMentoria,
  head: () => ({ meta: [{ title: "Nova Mentoria — Admin" }] }),
});

function NovoItemMentoria() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const upsert = useServerFn(upsertMentorshipIndividualGroup);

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
      toast.success("Mentoria criada");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_individual_groups"] });
      navigate({ to: "/admin/mentoria-individual" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 px-4 py-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Link 
            to="/admin/mentoria-individual" 
            className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface-3 text-muted-foreground hover:text-foreground transition-all border border-border/40"
          >
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-3xl font-black tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">
            Nova Mentoria Individual
          </h1>
        </div>
        <p className="text-muted-foreground text-sm ml-14">Crie um novo módulo ou item no catálogo de mentoria individual.</p>
      </div>

      <div className="surface-card p-8 bg-surface-2/40 border-border/30 backdrop-blur-xl shadow-2xl shadow-black/40">
        <MentorshipGroupForm 
          value={{ status: "published", position: 0 }} 
          onSubmit={(v) => save.mutate(v)} 
          submitting={save.isPending} 
          submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-lg shadow-[#bda86c]/20 font-black uppercase tracking-widest h-12"
        />
      </div>
    </div>
  );
}