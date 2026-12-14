import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Search, MessagesSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteConsultancyGroup } from "@/lib/admin.functions";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { 
  AdminManagementHeader, 
  AdminEmptyState 
} from "@/components/admin/admin-management-layout";

export const Route = createFileRoute("/_authenticated/admin/consultoria/")({
  ssr: false,
  component: AdminConsultancyList,
  head: () => ({ meta: [{ title: "Consultoria — Admin" }] }),
});

function AdminConsultancyList() {
  const [searchQuery, setSearchQuery] = useState("");
  const qc = useQueryClient();
  const delGroup = useServerFn(deleteConsultancyGroup);
  const router = useRouter();

  const { data: groups, isLoading } = useQuery({
    queryKey: ["admin", "consultancy_groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consultancy_groups" as any).select("*").order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as any[];
    },
  });

  const removeGroup = useMutation({
    mutationFn: (id: string) => delGroup({ data: { id } }),
    onSuccess: () => {
      toast.success("Consultoria excluída");
      qc.invalidateQueries({ queryKey: ["admin", "consultancy_groups"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = groups?.filter(g => 
    g.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <AdminManagementHeader 
        title="Consultoria"
        subtitle="Gerencie o catálogo de consultorias do poder."
        icon={Plus}
        actions={
          <>
            <Link 
              to="/admin/consultoria/novo-item" 
              className="btn-admin-item flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo módulo
            </Link>
            <Link 
              to="/admin/consultoria/nova-aula" 
              className="btn-admin-lesson flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Nova Aula
            </Link>
            <Link 
              to="/admin/consultoria/novo-material" 
              search={{ groupId: "", contentId: "" }}
              className="btn-admin-material flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo Material
            </Link>
          </>
        }
      />

      <div className="surface-card p-4 bg-surface-2/30 border-border/40">
        <div className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar consultorias..."
            className="input-field pl-9 h-11 bg-surface-2 border-border/30"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {isLoading ? (
          [1, 2, 3, 4].map(i => <div key={i} className="surface-card h-48 animate-pulse bg-surface-2/50 rounded-xl" />)
        ) : (
          <>
            {filtered?.map(course => {
              const contentCount = qc.getQueryData<any[]>(["admin", "consultancy_contents", course.id])?.length ?? 0;
              return (
                <div key={course.id} className="surface-card p-5 bg-surface-2/30 border-border/40 hover:border-primary/20 transition-all flex flex-col h-full group/card">
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-12 w-12 shrink-0 flex items-center justify-center rounded-xl bg-primary/5 border border-primary/10 text-primary/70 shadow-inner group-hover/card:text-primary transition-colors">
                      <MessagesSquare size={24} strokeWidth={2.5} />
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => router.navigate({ to: "/admin/consultoria/$id/editar", params: { id: course.id } })}
                        className="p-2 rounded-lg bg-surface-3 hover:bg-surface-4 text-muted-foreground hover:text-foreground transition-all border border-border/30 shadow-sm"
                        title="Editar Consultoria"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Deseja realmente excluir a consultoria "${course.title}"?`)) removeGroup.mutate(course.id);
                        }}
                        className="p-2 rounded-lg bg-surface-3 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all border border-border/30 shadow-sm"
                        title="Excluir Consultoria"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 mb-4">
                    <h3 className="font-black text-base tracking-tight mb-2 line-clamp-2">{course.title}</h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      {course.position !== undefined && (
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                          Ordem {course.position}
                        </span>
                      )}
                      <span className={cn(
                        "text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5",
                        course.status === "published" ? "text-emerald-500" : "text-amber-500"
                      )}>
                        <span className={cn("w-1.5 h-1.5 rounded-full", course.status === "published" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]")} />
                        {course.status === "published" ? "Publicado" : "Oculto"}
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                        {contentCount} {contentCount === 1 ? "AULA" : "AULAS"}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => router.navigate({ to: "/admin/consultoria/$id/aulas", params: { id: course.id } })}
                    className="btn-admin-lesson w-full flex items-center justify-center gap-2 font-black py-2.5 text-[11px] uppercase tracking-widest"
                  >
                    Aulas
                  </button>
                </div>
              );
            })}
            {(!filtered || filtered.length === 0) && (
              <div className="col-span-full">
                <AdminEmptyState 
                  message="Nenhuma consultoria cadastrada."
                  actionLabel="Criar primeiro item"
                  onAction={() => router.navigate({ to: "/admin/consultoria/novo-item" })}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Managed in dedicated pages now
