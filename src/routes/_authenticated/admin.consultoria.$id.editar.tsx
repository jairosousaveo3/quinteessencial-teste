import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Loader2,
  Pencil,
  Plus,
  Trash2,
  ShieldCheck,
  ShieldOff,
  Mail,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { listMembers, deleteMember, setMemberRole, resendMemberInvite } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/consultoria/$id/editar")({
  ssr: false,
  component: AdminMembers,
  head: () => ({ meta: [{ title: "Membros — Admin" }] }),
});

function AdminMembers() {
  const list = useServerFn(listMembers);
  const del = useServerFn(deleteMember);
  const setRole = useServerFn(setMemberRole);
  const resendInvite = useServerFn(resendMemberInvite);
  const qc = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all");
  const pageSize = 20;

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "members", page, search, statusFilter],
    queryFn: () =>
      list({
        data: {
          page,
          pageSize,
          search,
          status: statusFilter === "all" ? undefined : statusFilter,
        },
      }),
  });

  const members = data?.members ?? [];
  const totalPages = data?.totalPages ?? 0;

  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Membro excluído");
      qc.invalidateQueries({ queryKey: ["admin", "members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const roleMut = useMutation({
    mutationFn: (v: { user_id: string; role: "admin" | "member" }) => setRole({ data: v }),
    onSuccess: (_d, v) => {
      toast.success(v.role === "admin" ? "Promovido a administrador" : "Rebaixado para membro");
      qc.invalidateQueries({ queryKey: ["admin", "members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const resendMut = useMutation({
    mutationFn: (v: { email: string }) => resendInvite({ data: v }),
    onSuccess: (_, variables) => toast.success(`E-mail com link de acesso enviado para ${variables.email}`),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold truncate uppercase tracking-tight italic">Membros</h1>
          <p className="text-sm text-muted-foreground break-words">
            Crie e gerencie os usuários da plataforma.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <input
              className="input-field pl-9 h-10 text-sm"
              placeholder="Buscar por nome ou e-mail..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Link
            to="/admin/membros/novo"
            className="btn-primary flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-start shrink-0 h-10"
          >
            <Plus size={16} /> Novo membro
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: "all" as const, label: "Todos" },
          { value: "active" as const, label: "Ativos" },
          { value: "blocked" as const, label: "Bloqueados" },
        ].map((filter) => {
          const active = statusFilter === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => {
                setStatusFilter(filter.value);
                setPage(1);
              }}
              className={`h-8 rounded-full border px-3 text-[10px] font-black uppercase tracking-wider transition-colors ${
                active
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-surface-2 text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="animate-spin text-primary" />
        </div>
      ) : (
        <div className="surface-card p-0 overflow-hidden w-full max-w-full min-w-0 border-0 sm:border">
          {/* DESKTOP HEADER - Hidden on Tablet/Mobile */}
          <div className="hidden xl:grid xl:grid-cols-[1fr_250px_350px] bg-surface-2/50 border-b border-border">
            <div className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Membro
            </div>
            <div className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Status / Acesso
            </div>
            <div className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground text-right">
              Ações
            </div>
          </div>

          <div className="divide-y divide-border/50">
            {members.map((m) => (
              <div
                key={m.id}
                className="hover:bg-surface-2/30 transition-colors flex flex-col xl:grid xl:grid-cols-[1fr_250px_350px] p-3 xl:p-0"
              >
                {/* INFO: NOME, EMAIL E STATUS (MOBILE/TABLET) */}
                <div className="xl:px-4 xl:py-2 min-w-0">
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="font-bold text-[14px] xl:text-[13px] text-foreground break-words line-clamp-2 min-w-0">
                        {m.full_name || "Membro sem nome"}
                      </span>
                      {/* Status badge only on mobile/tablet next to name */}
                      <div className="flex xl:hidden items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                            m.status === "active"
                              ? "bg-green-500/10 border-green-500/20 text-green-500"
                              : "bg-destructive/10 border-destructive/20 text-destructive"
                          }`}
                        >
                          {m.status === "active" ? "ATIVO" : "BLOQUEADO"}
                        </span>
                        {m.isAdmin && (
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-accent flex items-center gap-1 shrink-0">
                            <ShieldCheck size={10} /> ADMIN
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[12px] xl:text-[11px] text-muted-foreground break-all xl:truncate mt-0 xl:mt-0">
                      {m.email}
                    </span>
                  </div>
                </div>

                {/* STATUS E ROLES (DESKTOP ONLY) */}
                <div className="hidden xl:flex xl:mt-0 xl:px-4 xl:py-2 items-center">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        m.status === "active"
                          ? "bg-green-500/10 border-green-500/20 text-green-500"
                          : "bg-destructive/10 border-destructive/20 text-destructive"
                      }`}
                    >
                      {m.status === "active" ? "ATIVO" : "BLOQUEADO"}
                    </span>
                    {m.isAdmin && (
                      <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-accent flex items-center gap-1">
                        <ShieldCheck size={10} /> ADMIN
                      </span>
                    )}
                  </div>
                </div>

                {/* AÇÕES */}
                <div className="mt-3 xl:mt-0 xl:px-4 xl:py-2">
                  <div className="grid grid-cols-2 gap-2 xl:flex xl:items-center xl:justify-end xl:gap-2">
                    <button
                      className="btn-secondary h-9 xl:h-7 px-2.5 text-[10px] font-bold uppercase tracking-wider gap-1.5 flex items-center justify-center"
                      disabled={resendMut.isPending}
                      onClick={() => resendMut.mutate({ email: m.email })}
                    >
                      {resendMut.isPending ? <Loader2 size={12} className="animate-spin" /> : <Mail size={12} />}
                      <span>Convite</span>
                    </button>

                    <Link
                      to="/admin/acessos"
                      search={{ memberId: m.id }}
                      className="btn-secondary h-9 xl:h-7 px-2.5 text-[10px] font-bold uppercase tracking-wider gap-1.5 flex items-center justify-center"
                    >
                      <Pencil size={12} />
                      <span>Editar</span>
                    </Link>

                    <Link
                      to="/admin/acessos"
                      search={{ memberId: m.id }}
                      className="btn-secondary h-9 xl:h-7 px-2.5 text-[10px] font-bold uppercase tracking-wider gap-1.5 flex items-center justify-center"
                    >
                      <ShieldCheck size={12} className="text-primary" />
                      <span>Acessos</span>
                    </Link>

                    {!m.isAdmin && (
                      <button
                        className="btn-secondary h-9 xl:h-7 px-2.5 text-[10px] font-bold uppercase tracking-wider gap-1.5 text-destructive hover:bg-destructive/5 border-destructive/20 flex items-center justify-center"
                        onClick={() => {
                          if (confirm(`Excluir ${m.email}?`)) delMut.mutate(m.id);
                        }}
                      >
                        <Trash2 size={12} />
                        <span>Excluir</span>
                      </button>
                    )}

                    {m.isAdmin && (
                      <button
                        className="btn-secondary h-9 xl:h-7 px-2.5 text-[10px] font-bold uppercase tracking-wider gap-1.5 text-orange-500/70 border-orange-500/20 flex items-center justify-center"
                        onClick={() => {
                          if (confirm(`Remover admin de ${m.email}?`))
                            roleMut.mutate({ user_id: m.id, role: "member" });
                        }}
                      >
                        <ShieldOff size={12} />
                        <span>Rebaixar</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-border bg-surface-2/30 flex items-center justify-between">
              <div className="text-xs text-muted-foreground font-medium">
                Página {page} de {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary h-8 w-8 p-0 flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary h-8 w-8 p-0 flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
          {members.length === 0 && (
            <div className="py-12 text-center text-muted-foreground border-t border-border">
              Nenhum membro encontrado.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
