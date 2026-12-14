import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, Star } from "lucide-react";
import { useResolvedStorageUrl } from "@/lib/storage-url";
import { type DirectoryProfile, initialsOf, isHighlighted, profileCompleteness } from "@/lib/directory";

export function DirectoryCard({
  p,
  categoryName,
  view = "grid",
}: {
  p: DirectoryProfile;
  categoryName?: string;
  view?: "grid" | "list";
}) {
  const navigate = useNavigate();

  const resolvedPhotoUrl = useResolvedStorageUrl(p.photo_url);

  const highlighted = isHighlighted(p);
  const completeness = profileCompleteness(p);

  return (
    <article
      onClick={() =>
        navigate({
          to: "/profissional/$id",
          params: { id: p.id },
          search: { view },
        })
      }
      className={`surface-card surface-hover group relative flex cursor-pointer overflow-hidden transition-all duration-300 hover:border-primary/40 ${
        view === "grid" ? "flex-col" : "h-36 flex-row sm:h-40"
      }`}
    >
      {/* FOTO */}
      <div
        className={`relative shrink-0 overflow-hidden bg-surface-3 ${
          view === "grid" ? "aspect-[4/3] w-full" : "h-full w-32 sm:w-40"
        }`}
      >
        {resolvedPhotoUrl ? (
          <img
            src={resolvedPhotoUrl}
            alt={`Foto de ${p.full_name}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-full w-full object-cover object-[center_top] transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-muted-foreground">
            {initialsOf(p.full_name)}
          </div>
        )}

        {/* DESTAQUE */}
        {highlighted && (
          <span
            title={
              p.featured
                ? "Destaque selecionado pela curadoria da comunidade"
                : `Perfil completo (${completeness}% das informações preenchidas)`
            }
            className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-background/85 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-primary backdrop-blur"
          >
            <Star size={10} />
            Destaque
          </span>
        )}
      </div>

      {/* CONTEÚDO */}
      <div className={`flex min-w-0 flex-1 flex-col p-3 ${view === "list" ? "justify-center" : ""}`}>
        <div className="min-w-0">
          {categoryName && (
            <p className="mb-1 truncate text-[9px] font-bold uppercase tracking-[0.16em] text-primary">
              {categoryName}
            </p>
          )}

          <h3 className="line-clamp-2 text-[15px] font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
            {p.full_name}
          </h3>

          {p.profession && <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{p.profession}</p>}
        </div>

        {/* BOTÃO */}
        <div className="mt-3">
          <Link
            to="/profissional/$id"
            params={{ id: p.id }}
            search={{ view }}
            onClick={(e) => e.stopPropagation()}
            className="btn-secondary h-9 w-full px-3 text-[11px] font-medium"
          >
            Ver perfil
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}
