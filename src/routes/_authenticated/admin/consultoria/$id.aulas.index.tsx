import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Paperclip, ChevronLeft, PlaySquare, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteConsultancyContent } from "@/lib/admin.functions";
import { contentTypeLabel } from "@/lib/content-types";

export const Route = createFileRoute("/_authenticated/admin/consultoria/$id/aulas/")({
  ssr: false,
  component: ConsultancyContentsPage,
  head: () => ({ meta: [{ title: "Aulas da Consultoria — Admin" }] }),
});

function ConsultancyContentsPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const del = useServerFn(deleteConsultancyContent);

  const { data: group } = useQuery({
    queryKey: ["admin", "consultancy_group", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("consultancy_groups").select("title").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: contents = [], isLoading } = useQuery({
    queryKey: ["admin", "consultancy_contents", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("consultancy_contents")
        .select("*")
        .eq("group_id", id)
        .order("position", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const remove = useMutation({
    mutationFn: (contentId: string) => del({ data: { id: contentId } }),
    onSuccess: () => {
      toast.success("Aula excluída");
      qc.invalidateQueries({ queryKey: ["admin", "consultancy_contents", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/admin/consultoria" className="btn-secondary p-2 rounded-full">
          <ChevronLeft size={20} />
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <PlaySquare size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Aulas e Materiais</h1>
            <p className="text-sm text-muted-foreground">Consultoria: {group?.title || "..."}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3 mb-4">
        <Link 
          to="/admin/consultoria/nova-aula"
          search={{ groupId: id }}
          className="btn-primary bg-indigo-600 hover:bg-indigo-700 text-white border-none shadow-lg shadow-indigo-900/20 flex items-center gap-2 px-4 py-2 rounded-lg"
        >
          <Plus size={16} /> Nova Aula
        </Link>
        <Link 
          to="/admin/consultoria/novo-material"
          search={{ groupId: id, contentId: "" }}
          className="btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none shadow-lg shadow-emerald-900/20 flex items-center gap-2 px-4 py-2 rounded-lg"
        >
          <Plus size={16} /> Novo Material
        </Link>
      </div>

      <div className="surface-card p-6">
        <div className="w-full space-y-6">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Aulas desta consultoria</h4>
          <div className="grid gap-2">
            {contents.map((c) => (
              <div key={c.id} className="surface-card p-3 flex items-center gap-3 bg-surface-2/50 border border-border/40">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{c.title}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    {contentTypeLabel(c.content_type as any)} · {c.status === "published" ? "Publicado" : "Oculto"}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Link 
                    to="/admin/consultoria/novo-material"
                    search={{ groupId: id, contentId: c.id }}
                    className="btn-secondary h-8 px-2 text-xs flex items-center justify-center" 
                    title="Materiais"
                  >
                    <Paperclip size={12} className="text-primary" />
                  </Link>
                  <Link 
                    to="/admin/consultoria/aulas/$contentId/editar"
                    params={{ contentId: c.id }}
                    className="btn-secondary h-8 px-2 text-xs flex items-center justify-center cursor-pointer"
                  >
                    <Pencil size={12} />
                  </Link>
                  <button 
                    className="btn-secondary h-8 px-2 text-xs text-destructive flex items-center justify-center"
                    onClick={(e) => { 
                      e.preventDefault(); 
                      if(confirm("Excluir aula?")) remove.mutate(c.id); 
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
            {contents.length === 0 && !isLoading && (
              <p className="text-center py-8 text-sm text-muted-foreground surface-card bg-surface-2/30">Nenhuma aula cadastrada nesta consultoria.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
