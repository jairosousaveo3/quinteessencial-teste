import { Search, ChevronDown, LayoutGrid, List } from "lucide-react";

export function MemberSectionHeader({
  title,
  subtitle,
  progressLabel = "Progresso geral",
  percent,
  completed,
  total,
}: {
  title: string;
  subtitle: string;
  progressLabel?: string;
  percent: number;
  completed: number;
  total: number;
}) {
  return (
    <div className="surface-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-extrabold break-words uppercase tracking-tighter">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2 sm:line-clamp-none">
            {subtitle}
          </p>
        </div>
        <div className="sm:min-w-[260px]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-bold">
              {progressLabel}
            </span>
            <span className="text-sm font-semibold gold-text">{percent}%</span>
          </div>
          <div className="progress-track mt-2">
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground font-bold">
            {completed} de {total} aulas concluídas
          </p>
        </div>
      </div>
    </div>
  );
}

export function MemberStatusFilters({
  filter,
  setFilter,
  counts,
  q,
  setQ,
  view,
  setView,
  searchPlaceholder = "Buscar...",
}: {
  filter: string;
  setFilter: (f: any) => void;
  counts: { all: number; in_progress: number; completed: number; not_started: number };
  q: string;
  setQ: (q: string) => void;
  view: "grid" | "list";
  setView: (v: "grid" | "list") => void;
  searchPlaceholder?: string;
}) {
  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-wrap gap-2">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
          Todos <span className="opacity-60">({counts.all})</span>
        </FilterChip>
        <FilterChip
          active={filter === "in_progress"}
          onClick={() => setFilter("in_progress")}
        >
          Em andamento <span className="opacity-60">({counts.in_progress})</span>
        </FilterChip>
        <FilterChip
          active={filter === "not_started"}
          onClick={() => setFilter("not_started")}
        >
          Não iniciados <span className="opacity-60">({counts.not_started})</span>
        </FilterChip>
        <FilterChip
          active={filter === "completed"}
          onClick={() => setFilter("completed")}
        >
          Concluídos <span className="opacity-60">({counts.completed})</span>
        </FilterChip>
      </div>
      <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto flex-1 xl:flex-none">
        <div className="relative flex-1 min-w-0 xl:w-72">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="input-field pl-9 h-11 w-full"
          />
        </div>
        <div className="flex items-center rounded-lg border border-border p-0.5 bg-surface-2 shrink-0">
          <button
            onClick={() => setView("grid")}
            className={`grid h-10 w-10 place-items-center rounded-md transition-all ${
              view === "grid"
                ? "bg-primary text-[var(--color-background)] shadow-lg shadow-primary/20"
                : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Grade"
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
            aria-label="Lista"
          >
            <List size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors ${
        active
          ? "bg-primary/15 text-primary border border-primary/30"
          : "border border-border text-muted-foreground hover:text-foreground hover:bg-surface-3"
      }`}
    >
      {children}
    </button>
  );
}
