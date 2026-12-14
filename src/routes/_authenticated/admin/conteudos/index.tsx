import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, ExternalLink, Paperclip, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { deleteContent } from "@/lib/admin.functions";
import { contentTypeLabel } from "@/lib/content-types";
import type { Database } from "@/integrations/supabase/types";

type ContentRow = Database["public"]["Tables"]["contents"]["Row"];
type ModuleRow = Database["public"]["Tables"]["modules"]["Row"];

const PAGE_SIZE = 20;

const modulesQuery = queryOptions({
  queryKey: ["admin", "content-modules"],
  queryFn: async () => {
    const { data, error } = await supabase.from("modules").select("*").order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ModuleRow[];
  },
});

function contentsQuery(params: {
  page: number;
  moduleFilter: string;
  typeFilter: string;
  searchQuery: string;
  modules: ModuleRow[];
}) {
  const { page, moduleFilter, typeFilter, searchQuery, modules } = params;

  return queryOptions({
    queryKey: ["admin", "contents", page, PAGE_SIZE, moduleFilter, typeFilter, searchQuery.trim().toLowerCase()],
    queryFn: async () => {
      let query = supabase
        .from("contents")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

      if (moduleFilter !== "all") {
        query = query.eq("module_id", moduleFilter);
      }

      if (typeFilter !== "all") {
        query = query.eq("content_type", typeFilter as ContentRow["content_type"]);
      }

      const search = searchQuery.trim();
      if (search) {
        const normalizedSearch = search.replace(/[(),]/g, " ").trim();
        const matchingModuleIds = modules
          .filter((m) => m.title.toLowerCase().includes(search.toLowerCase()))
          .map((m) => m.id);

        if (matchingModuleIds.length > 0) {
          query = query.or(`title.ilike.%${normalizedSearch}%,module_id.in.(${matchingModuleIds.join(",")})`);
        } else {
          query = query.ilike("title", `%${normalizedSearch}%`);
        }
      }

      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error, count } = await query.range(from, to);

      if (error) throw new Error(error.message);

      return {
        contents: (data ?? []) as ContentRow[],
        total: count ?? 0,
      };
    },
    placeholderData: keepPreviousData,
  });
}

export const Route = createFileRoute("/_authenticated/admin/conteudos/")({
  ssr: false,
  loader: ({ context }) => {
    (context as { queryClient: import("@tanstack/react-query").QueryClient }).queryClient.ensureQueryData(modulesQuery);
  },
  component: AdminContents,
  head: () => ({ meta: [{ title: "Aulas e Materiais — Admin" }] }),
});

function AdminContents() {
  const { data: modules } = useSuspenseQuery(modulesQuery);
  const qc = useQueryClient();
  const del = useServerFn(deleteContent);
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const { data, isFetching } = useQuery(contentsQuery({ page, moduleFilter, typeFilter, searchQuery, modules }));

  const contents = data?.contents ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const modulesById = useMemo(() => new Map(modules.map((m) => [m.id, m])), [modules]);

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Conteúdo excluído");
      if (contents.length === 1 && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      }
      qc.invalidateQueries({ queryKey: ["admin", "contents"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {/* Header Compacto */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Aulas e Materiais</h1>
          <p className="text-xs text-muted-foreground">Gerencie o conteúdo de todos os módulos.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <select
            className="input-field h-9 text-xs flex-1 lg:w-48"
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Todos os itens</option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
          <Link
            to="/admin/conteudos/novo"
            className="btn-primary h-9 px-3 text-xs whitespace-nowrap flex items-center lg:w-auto justify-center"
            disabled={modules.length === 0}
          >
            <Plus size={14} className="mr-1" /> Novo item
          </Link>
        </div>
      </div>

      {/* Busca e Filtros de Tipo */}
      <div className="flex flex-col xl:flex-row gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
          <input
            type="text"
            placeholder="Buscar por título ou origem..."
            className="input-field h-9 pl-9 text-xs w-full"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="flex flex-wrap p-1 bg-surface-3 rounded-lg w-full xl:w-fit overflow-x-auto no-scrollbar">
          {[
            { id: "all", label: "Todos" },
            { id: "lesson", label: "Aulas" },
            { id: "pdf", label: "PDFs" },
            { id: "presentation", label: "Apresentações" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTypeFilter(t.id);
                setPage(1);
              }}
              className={cn(
                "px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-md transition-all whitespace-nowrap flex-1 md:flex-initial",
                typeFilter === t.id ? "bg-primary text-black" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {modules.length === 0 && (
        <p className="text-muted-foreground">Crie um item na Área Principal antes de adicionar aulas.</p>
      )}

      <div className={cn("flex flex-col gap-1.5", isFetching && "opacity-70")}>
        {contents.map((c) => {
          const mod = modulesById.get(c.module_id);
          return (
            <div
              key={c.id}
              className="surface-card p-0 overflow-hidden border-border/30 hover:border-primary/20 transition-all shadow-sm"
            >
              <div className="py-3 px-4 flex flex-col xl:flex-row xl:items-center gap-3 xl:gap-4">
                {/* Informações: Título + Badges + Origem */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col md:flex-row md:items-start xl:items-center gap-2 md:gap-3">
                    {/* Título e Badges em bloco flexível */}
                    <div className="flex-1 min-w-0 flex flex-col md:flex-row md:items-center gap-2">
                      <h4 className="font-bold text-sm tracking-tight line-clamp-2 md:line-clamp-1 xl:line-clamp-1 min-w-0 xl:max-w-[400px]">
                        {c.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <span className="px-1.5 py-0.5 rounded bg-surface-3 text-[9px] font-black uppercase tracking-widest text-muted-foreground border border-border/50 whitespace-nowrap">
                          {contentTypeLabel(c.content_type)}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border whitespace-nowrap",
                            c.status === "published"
                              ? "bg-emerald-500/5 text-emerald-500 border-emerald-500/20"
                              : "bg-amber-500/5 text-amber-500 border-amber-500/20",
                          )}
                        >
                          {c.status === "published" ? "Publicado" : "Oculto"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Origem em linha própria (Tablet/Mobile) ou ao lado (Desktop) */}
                  <p className="text-[11px] text-muted-foreground font-medium mt-1.5 xl:mt-0.5 opacity-70 break-words">
                    {mod?.title ?? "Sem Módulo"}
                  </p>
                </div>

                {/* Ações */}
                <div className="shrink-0 pt-3 xl:pt-0 border-t xl:border-t-0 border-border/10">
                  <div className="grid grid-cols-2 md:grid-cols-4 xl:flex xl:items-center gap-1.5 w-full xl:w-auto">
                    <a
                      href={c.drive_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary h-8 px-2 md:px-3 text-[10px] font-bold uppercase tracking-wider gap-1.5 justify-center"
                    >
                      <ExternalLink size={12} />
                      <span className="hidden sm:inline md:inline">Abrir</span>
                      <span className="sm:hidden md:hidden">Abrir</span>
                    </a>

                    <Link
                      to="/admin/conteudos/$id/materiais"
                      params={{ id: c.id }}
                      className="btn-secondary h-8 px-2 md:px-3 text-[10px] font-bold uppercase tracking-wider gap-1.5 justify-center"
                    >
                      <Paperclip size={12} className="text-primary" />
                      <span className="hidden sm:inline md:inline">Materiais</span>
                      <span className="sm:hidden md:hidden text-[9px]">Materiais</span>
                    </Link>

                    <Link
                      to="/admin/conteudos/$id/editar"
                      params={{ id: c.id }}
                      className="btn-secondary h-8 px-2 md:px-3 text-[10px] font-bold uppercase tracking-wider gap-1.5 justify-center"
                    >
                      <Pencil size={12} />
                      <span className="hidden sm:inline md:inline">Editar</span>
                      <span className="sm:hidden md:hidden">Editar</span>
                    </Link>

                    <button
                      className="btn-secondary h-8 px-2 md:px-3 text-[10px] font-bold uppercase tracking-wider gap-1.5 justify-center text-destructive hover:bg-destructive/5 border-destructive/20"
                      onClick={() => {
                        if (confirm("Excluir este conteúdo?")) remove.mutate(c.id);
                      }}
                    >
                      <Trash2 size={12} />
                      <span className="hidden sm:inline md:inline">Excluir</span>
                      <span className="sm:hidden md:hidden">Excluir</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {contents.length === 0 && modules.length > 0 && (
          <div className="py-12 text-center surface-card border-dashed border-2 border-border/40">
            <p className="text-sm text-muted-foreground">Nenhum item encontrado para os filtros selecionados.</p>
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
          <p className="text-[11px] text-muted-foreground">
            {total} {total === 1 ? "item" : "itens"} · Página {page} de {totalPages}
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              className="btn-secondary h-8 px-3 text-[10px] font-bold uppercase tracking-wider flex-1 sm:flex-none justify-center"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Anterior
            </button>
            <span className="text-[11px] text-muted-foreground whitespace-nowrap">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn-secondary h-8 px-3 text-[10px] font-bold uppercase tracking-wider flex-1 sm:flex-none justify-center"
              disabled={page >= totalPages || isFetching}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Próxima
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
