import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, Loader2, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteModule, deleteContent, deleteAttachment } from "@/lib/admin.functions";
import { q, type ContentRow } from "./route";
import { cn } from "@/lib/utils";
import { 
  AdminManagementHeader, 
  AdminEmptyState 
} from "@/components/admin/admin-management-layout";

export const Route = createFileRoute("/_authenticated/admin/modulos/")({
  ssr: false,
  component: AdminModulesList,
  head: () => ({ meta: [{ title: "Área Principal — Admin" }] }),
});

function AdminModulesList() {
  const { data: modules } = useSuspenseQuery(q);
  const qc = useQueryClient();
  const del = useServerFn(deleteModule);
  const router = useRouter();

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Módulo excluído");
      qc.invalidateQueries({ queryKey: ["admin", "modules"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const visible = modules.filter((m) => !m.title.includes("Sessão Extraordinária"));

  return (
    <div className="space-y-8">
      <AdminManagementHeader 
        title="Área Principal"
        subtitle="Gerencie os módulos da trilha principal."
        icon={Plus}
        actions={
          <>
            <Link
              to="/admin/modulos/novo"
              className="btn-admin-item flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo módulo
            </Link>
            <Link
              to="/admin/modulos/aulas-geral"
              className="btn-admin-lesson flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Nova Aula
            </Link>
            <Link
              to="/admin/materiais/novo"
              className="btn-admin-material flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo Material
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {visible.map((m) => {
          const contentCount = qc.getQueryData<ContentRow[]>(["admin", "contents", m.id])?.length ?? 0;
          return (
            <div key={m.id} className="surface-card p-5 bg-surface-2/30 border-border/40 hover:border-primary/20 transition-all flex flex-col h-full">
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 shrink-0 flex items-center justify-center rounded-xl bg-primary/5 border border-primary/10 text-primary/70 shadow-inner group-hover/inner:text-primary transition-colors">
                  <BookOpen size={24} strokeWidth={2.5} />
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => router.navigate({ to: "/admin/modulos/$id/editar", params: { id: m.id } })}
                    className="p-2 rounded-lg bg-surface-3 hover:bg-surface-4 text-muted-foreground hover:text-foreground transition-all border border-border/30 shadow-sm"
                    title="Editar Módulo"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Excluir este módulo e todas as aulas?")) remove.mutate(m.id);
                    }}
                    className="p-2 rounded-lg bg-surface-3 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all border border-border/30 shadow-sm"
                    title="Excluir Módulo"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-w-0 mb-4">
                <h3 className="font-black text-base tracking-tight mb-2 line-clamp-2">{m.title}</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                    Ordem {m.position}
                  </span>
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5",
                    m.status === "published" ? "text-emerald-500" : "text-amber-500"
                  )}>
                    <span className={cn("w-1.5 h-1.5 rounded-full", m.status === "published" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]")} />
                    {m.status === "published" ? "Publicado" : "Oculto"}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                    {contentCount} {contentCount === 1 ? "AULA" : "AULAS"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => router.navigate({ to: "/admin/modulos/$id/aulas", params: { id: m.id } })}
                className="btn-admin-lesson w-full flex items-center justify-center gap-2 font-black py-2.5 text-[11px] uppercase tracking-widest"
              >
                Aulas
              </button>
            </div>
          );
        })}

        {visible.length === 0 && (
          <div className="col-span-full">
            <AdminEmptyState 
              message="Nenhum módulo cadastrado na trilha principal."
              actionLabel="Criar primeiro módulo"
              onAction={() => router.navigate({ to: "/admin/modulos/novo" })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Managed in dedicated pages now
