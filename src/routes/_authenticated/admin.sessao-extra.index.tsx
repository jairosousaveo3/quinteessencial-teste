import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Paperclip, ExternalLink, PlayCircle, Loader2, PlaySquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteExtraSession, deleteExtraContent, deleteExtraAttachment } from "@/lib/admin.functions";
import { toDisplayImageUrl } from "@/lib/drive";
import { contentTypeLabel } from "@/lib/content-types";
import { cn } from "@/lib/utils";
import { 
  AdminManagementHeader, 
  AdminEmptyState, 
} from "@/components/admin/admin-management-layout";

const qExtraSessions = queryOptions({
  queryKey: ["admin", "extra_sessions"],
  queryFn: async () => {
    const { data, error } = await supabase.from("extra_sessions").select("*").order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return data || [];
  },
});

export const Route = createFileRoute("/_authenticated/admin/sessao-extra/")({
  ssr: false,
  loader: ({ context }) => {
    (context as any).queryClient.ensureQueryData(qExtraSessions);
  },
  component: AdminSessaoExtraList,
  head: () => ({ meta: [{ title: "Sessão Especial — Admin" }] }),
});

function AdminSessaoExtraList() {
  const { data: sessions } = useSuspenseQuery(qExtraSessions);
  const qc = useQueryClient();
  const delSession = useServerFn(deleteExtraSession);
  const router = useRouter();

  const removeSession = useMutation({
    mutationFn: (id: string) => delSession({ data: { id } }),
    onSuccess: () => {
      toast.success("Sessão excluída");
      qc.invalidateQueries({ queryKey: ["admin", "extra_sessions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-8">
      <AdminManagementHeader 
        title="Sessão Especial"
        subtitle="Gerencie os conteúdos independentes da trilha principal."
        icon={Plus}
        actions={
          <>
            <Link
              to="/admin/sessao-extra/nova-sessao"
              className="btn-admin-item flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo item
            </Link>
            <Link
              to="/admin/sessao-extra/nova-aula"
              className="btn-admin-lesson flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Nova Aula
            </Link>
            <Link
              to="/admin/sessao-extra/novo-material"
              className="btn-admin-material flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo Material
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {sessions.map((s) => {
          const contentCount = qc.getQueryData<any[]>(["admin", "extra_contents", s.id])?.length ?? 0;
          return (
            <div key={s.id} className="surface-card p-5 bg-surface-2/30 border-border/40 hover:border-primary/20 transition-all flex flex-col h-full">
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 shrink-0 flex items-center justify-center rounded-xl bg-primary/5 border border-primary/10 text-primary/70 shadow-inner group-hover/inner:text-primary transition-colors">
                  <PlaySquare size={24} strokeWidth={2.5} />
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => router.navigate({ to: "/admin/sessao-extra/$id/editar", params: { id: s.id } })}
                    className="p-2 rounded-lg bg-surface-3 hover:bg-surface-4 text-muted-foreground hover:text-foreground transition-all border border-border/30 shadow-sm"
                    title="Editar Sessão"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Excluir esta sessão e todas as aulas?")) removeSession.mutate(s.id);
                    }}
                    className="p-2 rounded-lg bg-surface-3 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all border border-border/30 shadow-sm"
                    title="Excluir Sessão"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-w-0 mb-4">
                <h3 className="font-black text-base tracking-tight mb-2 line-clamp-2">{s.title}</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                    Ordem {s.position}
                  </span>
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5",
                    s.status === "published" ? "text-emerald-500" : "text-amber-500"
                  )}>
                    <span className={cn("w-1.5 h-1.5 rounded-full", s.status === "published" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]")} />
                    {s.status === "published" ? "Publicado" : "Oculto"}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                    {contentCount} {contentCount === 1 ? "AULA" : "AULAS"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => router.navigate({ to: "/admin/sessao-extra/$id/aulas", params: { id: s.id } })}
                className="btn-admin-lesson w-full flex items-center justify-center gap-2 font-black py-2.5 text-[11px] uppercase tracking-widest"
              >
                Aulas
              </button>
            </div>
          );
        })}

        {sessions.length === 0 && (
          <div className="col-span-full">
            <AdminEmptyState 
              message="Nenhuma sessão extra cadastrada."
              actionLabel="Criar primeiro item"
              onAction={() => router.navigate({ to: "/admin/sessao-extra/nova-sessao" })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Managed in dedicated pages now

