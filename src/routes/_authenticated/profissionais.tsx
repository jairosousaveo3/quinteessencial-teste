import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { queryOptions, useSuspenseQuery, type QueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, UserPlus, Users, LayoutGrid, List } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { useAreaTexts } from "@/hooks/use-navigation-labels";
import { DirectoryCard } from "@/components/directory-card";
import { UF, isHighlighted, profileCompleteness, type DirectoryCategory, type DirectoryProfile } from "@/lib/directory";

const PAGE_SIZE = 12;

export const directoryQuery = queryOptions({
  queryKey: ["directory", "approved"],
  queryFn: async () => {
    const [profiles, categories] = await Promise.all([
      supabase
        .from("directory_profiles")
        .select("*")
        .eq("status", "approved")
        .order("featured", { ascending: false })
        .order("position", { ascending: true })
        .order("full_name", { ascending: true }),
      supabase.from("directory_categories").select("*").order("position", { ascending: true }),
    ]);

    if (profiles.error) throw new Error(profiles.error.message);
    if (categories.error) throw new Error(categories.error.message);

    return {
      profiles: (profiles.data ?? []) as DirectoryProfile[],
      categories: (categories.data ?? []) as DirectoryCategory[],
    };
  },
});

export const Route = createFileRoute("/_authenticated/profissionais")({
  ssr: false,
  loader: ({ context }) => {
    (context as { queryClient: QueryClient }).queryClient.ensureQueryData(directoryQuery);
  },
  component: Profissionais,
  errorComponent: ({ error }) => (
    <div className="p-8 text-destructive" role="alert">
      {error.message}
    </div>
  ),
  notFoundComponent: () => <div className="p-8">Nada encontrado.</div>,
  head: () => ({
    meta: [
      { title: "Profissionais parceiros" },
      {
        name: "description",
        content: "Conheça os aliados do poder, veja seus serviços e acesse o perfil de cada profissional.",
      },
      { property: "og:title", content: "Profissionais parceiros" },
      {
        property: "og:description",
        content: "Diretório de profissionais da mentoria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function Profissionais() {
  const navLabels = useAreaTexts();
  const { data } = useSuspenseQuery(directoryQuery);
  const search = useSearch({ strict: false }) as any;

  const [term, setTerm] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [uf, setUf] = useState<string>("all");
  const [format, setFormat] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">(search?.view === "list" ? "list" : "grid");

  const catName = useMemo(() => Object.fromEntries(data.categories.map((c) => [c.id, c.name])), [data.categories]);

  const list = useMemo(() => {
    const t = term.trim().toLowerCase();

    const filtered = data.profiles.filter((p) => {
      if (cat !== "all" && p.category_id !== cat) return false;
      if (uf !== "all" && p.state !== uf) return false;
      if (format !== "all" && p.service_format !== format && p.service_format !== "ambos") return false;
      if (!t) return true;

      return [
        p.full_name,
        p.profession,
        p.company,
        p.pitch,
        p.presentation,
        p.city,
        ...(p.services ?? []),
        ...(p.products ?? []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(t);
    });

    return filtered.sort((a, b) => {
      const ha = Number(isHighlighted(a));
      const hb = Number(isHighlighted(b));
      if (ha !== hb) return hb - ha;

      const ca = profileCompleteness(a);
      const cb = profileCompleteness(b);
      if (ca !== cb) return cb - ca;

      return a.full_name.localeCompare(b.full_name, "pt-BR");
    });
  }, [data.profiles, term, cat, uf, format]);

  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [term, cat, uf, format]);

  function goTo(p: number) {
    setPage(Math.max(1, Math.min(pageCount, p)));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <AppShell title={navLabels.nav_parceiros_label} subtitle={navLabels.nav_parceiros_subtitle}>
      <div className="space-y-6">
        <div className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users size={16} className="text-primary" />
            {data.profiles.length} profissionais disponíveis na comunidade.
          </p>

          <Link to="/divulgar-servico" className="btn-primary h-10 px-4 text-sm">
            <UserPlus size={15} />
            QUERO SER ALIADO DO PODER
          </Link>
        </div>

        <div className="surface-card space-y-4 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-full flex-1 items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  className="input-field h-11 pl-9"
                  placeholder="Qual serviço, produto ou profissional você procura?"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
              </div>

              <div className="shrink-0 rounded-lg border border-border bg-surface-2 p-0.5 flex items-center">
                <button
                  onClick={() => setView("grid")}
                  className={`grid h-10 w-10 place-items-center rounded-md transition-all ${
                    view === "grid"
                      ? "bg-primary text-[var(--color-background)] shadow-lg shadow-primary/20"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-label="Visualização em grade"
                  title="Grade"
                >
                  <LayoutGrid size={18} />
                </button>

                <button
                  onClick={() => setView("list")}
                  className={`grid h-10 w-10 place-items-center rounded-md transition-all ${
                    view === "list"
                      ? "bg-primary text-[var(--color-background)] shadow-lg shadow-primary/20"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-label="Visualização em lista"
                  title="Lista"
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <SlidersHorizontal size={12} />
              Filtros
            </span>

            <select className="input-field h-10 w-full sm:w-64" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">Área de Atuação: Todas</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select className="input-field h-10 w-full sm:w-auto" value={uf} onChange={(e) => setUf(e.target.value)}>
              <option value="all">Estado: Todos</option>
              {UF.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <select
              className="input-field h-10 w-full sm:w-auto"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
            >
              <option value="all">Modalidade: Todas</option>
              <option value="online">Atende online</option>
              <option value="presencial">Atende presencial</option>
            </select>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <p className="font-medium">Nenhum profissional encontrado.</p>
            <p className="mt-1 text-sm text-muted-foreground">Ajuste a busca ou os filtros para ver mais resultados.</p>
          </div>
        ) : (
          <>
            <div className={view === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "space-y-4"}>
              {pageItems.map((p) => (
                <DirectoryCard
                  key={p.id}
                  p={p}
                  categoryName={p.category_id ? catName[p.category_id] : undefined}
                  view={view}
                />
              ))}
            </div>

            <div className="surface-card flex flex-col items-center gap-3 p-4 sm:flex-row sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Mostrando {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, list.length)} de{" "}
                {list.length}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goTo(safePage - 1)}
                  disabled={safePage === 1}
                  aria-label="Página anterior"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-surface-3 hover:text-foreground disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                </button>

                {Array.from({ length: pageCount }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === pageCount || Math.abs(n - safePage) <= 1)
                  .map((n, i, arr) => (
                    <span key={n} className="flex items-center gap-1.5">
                      {i > 0 && n - arr[i - 1] > 1 && <span className="text-xs text-muted-foreground">…</span>}
                      <button
                        type="button"
                        onClick={() => goTo(n)}
                        aria-current={n === safePage ? "page" : undefined}
                        className={`h-9 min-w-9 rounded-lg border px-2 text-xs transition ${
                          n === safePage
                            ? "border-primary/40 bg-primary/15 text-foreground"
                            : "border-border text-muted-foreground hover:bg-surface-3 hover:text-foreground"
                        }`}
                      >
                        {n}
                      </button>
                    </span>
                  ))}

                <button
                  type="button"
                  onClick={() => goTo(safePage + 1)}
                  disabled={safePage === pageCount}
                  aria-label="Próxima página"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-surface-3 hover:text-foreground disabled:opacity-40"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
