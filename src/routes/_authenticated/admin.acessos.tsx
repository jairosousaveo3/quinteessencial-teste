import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listMembers, listAllAccess, setMemberAccess } from "@/lib/admin.functions";
import {
  LayoutGrid,
  MessageSquare,
  User as UserIcon,
  Users,
  PlaySquare,
  Search,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Calendar,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Loader2,
  Filter,
} from "lucide-react";

import { z } from "zod";

export const Route = createFileRoute("/_authenticated/admin/acessos")({
  ssr: false,
  validateSearch: (search) =>
    z
      .object({
        memberId: z.string().optional(),
      })
      .parse(search),
  component: AdminAccess,
  head: () => ({ meta: [{ title: "Acessos — Admin" }] }),
});

type ContentType = "module" | "consultancy" | "mentorship_individual" | "mentorship" | "extra_session" | "event";

function AdminAccess() {
  const { memberId: searchMemberId } = Route.useSearch();
  const list = useServerFn(listMembers);
  const access = useServerFn(listAllAccess);
  const setAcc = useServerFn(setMemberAccess);
  const qc = useQueryClient();

  const PAGE_SIZE = 20;
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(searchMemberId || null);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all");

  const normalizedSearch = q.trim();
  const statusParam = statusFilter === "all" ? undefined : statusFilter;

  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ["admin", "access-members", page, PAGE_SIZE, normalizedSearch, statusParam ?? "all"],
    queryFn: () =>
      list({
        data: {
          page,
          pageSize: PAGE_SIZE,
          search: normalizedSearch || undefined,
          status: statusParam,
          excludeAdmins: true,
        },
      }),
    placeholderData: (previousData) => previousData,
  });

  const members = membersData?.members ?? [];
  const totalCount = membersData?.totalCount ?? 0;
  const totalPages = Math.max(1, membersData?.totalPages ?? 1);

  const { data: acc } = useQuery({
    queryKey: ["admin", "access"],
    queryFn: () => access(),
  });

  const { data: allContent } = useQuery({
    queryKey: ["admin", "all-content"],
    queryFn: async () => {
      const [modules, consultancy, mentorshipInd, mentorship, extra, events] = await Promise.all([
        supabase.from("modules").select("id, title").order("position"),
        supabase.from("consultancy_groups").select("id, title").order("position"),
        supabase.from("mentorship_individual_groups").select("id, title").order("position"),
        supabase.from("mentorship_groups").select("id, title").order("position"),
        supabase.from("extra_sessions").select("id, title").order("position"),
        supabase.from("power_events").select("id, title").order("event_date"),
      ]);

      return {
        module: (modules.data || []) as { id: string; title: string }[],
        consultancy: (consultancy.data || []) as { id: string; title: string }[],
        mentorship_individual: (mentorshipInd.data || []) as { id: string; title: string }[],
        mentorship: (mentorship.data || []) as { id: string; title: string }[],
        extra_session: (extra.data || []) as { id: string; title: string }[],
        event: (events.data || []) as { id: string; title: string }[],
      };
    },
  });

  useEffect(() => {
    setPage(1);
    setExpandedId(null);
  }, [normalizedSearch, statusFilter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
      setExpandedId(null);
    }
  }, [page, totalPages]);

  const goToPage = (nextPage: number) => {
    const safePage = Math.min(Math.max(nextPage, 1), totalPages);
    if (safePage === page) return;
    setExpandedId(null);
    setPage(safePage);
  };

  const toggle = useMutation({
    mutationFn: (v: { member_id: string; content_id: string; granted: boolean; type: ContentType }) =>
      setAcc({
        data: {
          member_id: v.member_id,
          content_id: v.content_id,
          content_type: v.type,
          granted: v.granted,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "access"] });
      toast.success("Acesso atualizado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const categories: { id: ContentType; label: string; icon: any }[] = [
    { id: "module", label: "SOCIEDADE DO PODER", icon: LayoutGrid },
    { id: "extra_session", label: "SESSÃO EXTRAORDINÁRIA", icon: PlaySquare },
    { id: "consultancy", label: "CONSULTORIA DO PODER", icon: MessageSquare },
    { id: "mentorship", label: "MENTORIA EM GRUPO", icon: Users },
    { id: "mentorship_individual", label: "MENTORIA INDIVIDUAL", icon: UserIcon },
    { id: "event", label: "EVENTOS DO PODER", icon: Calendar },
  ];

  const getGrantedSetsForMember = (mId: string) => {
    const initial = {
      module: new Set<string>(),
      consultancy: new Set<string>(),
      mentorship_individual: new Set<string>(),
      mentorship: new Set<string>(),
      extra_session: new Set<string>(),
      event: new Set<string>(),
    };

    if (!acc || !mId) return initial;

    acc.modules.filter((i: any) => i.member_id === mId).forEach((i: any) => initial.module.add(i.module_id));
    acc.consultancy.filter((i: any) => i.member_id === mId).forEach((i: any) => initial.consultancy.add(i.group_id));
    acc.mentorship_individual
      .filter((i: any) => i.member_id === mId)
      .forEach((i: any) => initial.mentorship_individual.add(i.group_id));
    acc.mentorship.filter((i: any) => i.member_id === mId).forEach((i: any) => initial.mentorship.add(i.group_id));
    acc.extra_session
      .filter((i: any) => i.member_id === mId)
      .forEach((i: any) => initial.extra_session.add(i.session_id));
    acc.events.filter((i: any) => i.member_id === mId).forEach((i: any) => initial.event.add(i.event_id));

    return initial;
  };

  return (
    <div className="w-full space-y-6 max-w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold italic tracking-tight uppercase">GESTÃO DE ACESSOS</h1>
          <p className="text-sm text-muted-foreground break-words">
            Gerencie as permissões de acesso de cada membro individualmente.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {/* Barra de Busca e Filtros */}
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome ou e-mail..."
              className="w-full input-field pl-9 h-11 text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-surface-2/50 rounded-xl border border-border/50 shrink-0">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${statusFilter === "all" ? "bg-primary text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              Todos
            </button>
            <button
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${statusFilter === "active" ? "bg-primary text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              Ativos
            </button>
            <button
              onClick={() => setStatusFilter("blocked")}
              className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${statusFilter === "blocked" ? "bg-primary text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              Bloqueados
            </button>
          </div>
        </div>

        {/* Lista de Membros */}
        {isLoadingMembers ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((m) => {
              const isExpanded = expandedId === m.id;
              const grantedSets = getGrantedSetsForMember(m.id);

              return (
                <div
                  key={m.id}
                  className={`surface-card p-0 overflow-hidden transition-all duration-300 border ${isExpanded ? "ring-1 ring-primary/30 border-primary/30 shadow-lg shadow-primary/5" : "hover:border-primary/20"}`}
                >
                  {/* Cabeçalho do Item (Membro) */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : m.id)}
                    className="w-full flex items-center gap-3 p-4 text-left transition-colors hover:bg-surface-2/30"
                  >
                    <div
                      className={`shrink-0 transition-transform duration-300 ${isExpanded ? "rotate-180 text-primary" : "text-muted-foreground"}`}
                    >
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-bold text-[14px] text-foreground truncate">
                          {m.full_name || "Membro sem nome"}
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                            m.status === "active"
                              ? "bg-green-500/10 border-green-500/20 text-green-500"
                              : "bg-destructive/10 border-destructive/20 text-destructive"
                          }`}
                        >
                          {m.status === "active" ? "ATIVO" : "BLOQUEADO"}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate font-medium uppercase tracking-wider">
                        {m.email}
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 shrink-0">
                      <div className="btn-secondary px-3 py-1.5 h-8 text-[10px] font-black uppercase tracking-widest gap-2 flex items-center">
                        <ShieldCheck size={14} className={isExpanded ? "text-primary" : "text-muted-foreground"} />
                        <span>Acessos</span>
                      </div>
                    </div>
                  </button>

                  {/* Área Expandida (Permissões) */}
                  {isExpanded && (
                    <div className="border-t border-border/50 bg-surface-2/10">
                      <div className="p-4 sm:p-6 space-y-8">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary/80">
                            Permissões de Acesso
                          </h4>
                          <div className="h-px bg-border/50 flex-1" />
                        </div>

                        <div className="grid gap-8 lg:grid-cols-2 xl:grid-cols-3">
                          {categories.map((cat) => {
                            const items = allContent?.[cat.id] || [];
                            const Icon = cat.icon;

                            return (
                              <div key={cat.id} className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                                  <Icon size={14} className="text-primary" />
                                  <h3 className="text-[10px] font-black tracking-widest text-primary uppercase">
                                    {cat.label}
                                  </h3>
                                </div>

                                <div className="space-y-1">
                                  {items.map((item) => {
                                    const isGranted = grantedSets[cat.id].has(item.id);
                                    const isPending =
                                      toggle.isPending &&
                                      toggle.variables?.member_id === m.id &&
                                      toggle.variables?.content_id === item.id;

                                    return (
                                      <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-4 py-2 px-3 rounded-lg hover:bg-surface-3/30 transition-colors group"
                                      >
                                        <div className="flex items-start gap-3 min-w-0">
                                          <div
                                            className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 transition-colors ${isGranted ? "bg-primary shadow-[0_0_8px_rgba(189,168,108,0.5)]" : "bg-surface-3"}`}
                                          />
                                          <span className="text-[13px] font-medium text-foreground/90 group-hover:text-foreground break-words leading-relaxed">
                                            {item.title}
                                          </span>
                                        </div>

                                        <button
                                          onClick={() =>
                                            toggle.mutate({
                                              member_id: m.id,
                                              content_id: item.id,
                                              granted: !isGranted,
                                              type: cat.id,
                                            })
                                          }
                                          disabled={toggle.isPending}
                                          className={`relative inline-flex h-5 w-10 items-center rounded-full transition-all duration-300 focus:outline-none shrink-0 ${
                                            isGranted ? "bg-primary" : "bg-surface-3"
                                          } ${isPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                                        >
                                          <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${
                                              isGranted ? "translate-x-5.5" : "translate-x-1"
                                            }`}
                                          />
                                        </button>
                                      </div>
                                    );
                                  })}
                                  {items.length === 0 && (
                                    <p className="text-[10px] text-muted-foreground italic py-2 pl-4">
                                      Nenhum conteúdo cadastrado.
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {members.length === 0 && (
              <div className="surface-card py-20 text-center text-muted-foreground">
                <ShieldAlert size={32} className="mx-auto mb-3 opacity-20" />
                <p className="text-sm">Nenhum membro encontrado com os filtros atuais.</p>
              </div>
            )}

            {totalCount > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <p className="text-xs text-muted-foreground">
                  {totalCount} membro{totalCount === 1 ? "" : "s"} • Página {page} de {totalPages}
                </p>
                <div className="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => goToPage(page - 1)}
                    disabled={page <= 1 || isLoadingMembers}
                    className="btn-secondary h-9 px-3 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Anterior
                  </button>
                  <span className="px-2 text-xs font-semibold text-muted-foreground whitespace-nowrap text-center">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => goToPage(page + 1)}
                    disabled={page >= totalPages || isLoadingMembers}
                    className="btn-secondary h-9 px-3 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
