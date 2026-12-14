import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { resolveStorageUrls } from "@/lib/storage-url";
import { useMutation, useQueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { upsertBanner, deleteBanner } from "@/lib/admin.functions";
import type { Database } from "@/integrations/supabase/types";

type BannerRow = Database["public"]["Tables"]["banners"]["Row"];

const q = queryOptions({
  queryKey: ["admin", "banners"],
  queryFn: async () => {
    const { data, error } = await supabase.from("banners").select("*").order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as BannerRow[];
  },
});

export const Route = createFileRoute("/_authenticated/admin/banners/")({
  ssr: false,
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(q);
  },
  component: AdminBanners,
});

function AdminBanners() {
  const { data: banners } = useSuspenseQuery(q);
  const qc = useQueryClient();
  const upsert = useServerFn(upsertBanner);
  const del = useServerFn(deleteBanner);
  const [editing, setEditing] = useState<Partial<BannerRow> | null>(null);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    async function resolveUrls() {
      if (banners && banners.length > 0) {
        const urls = banners.map(b => b.image_url).filter(Boolean);
        if (urls.length > 0) {
          const mapping = await resolveStorageUrls(urls);
          setResolvedUrls(mapping);
        }
      }
    }
    resolveUrls();
  }, [banners]);

  const save = useMutation({
    mutationFn: (input: Partial<BannerRow>) =>
      upsert({
        data: {
          id: input.id,
          title: input.title ?? "",
          image_url: input.image_url ?? "",
          link_url: input.link_url ?? "",
          active: input.active ?? true,
          position: input.position ?? 0,
          placement: (input.placement as "home" | "module") ?? "home",
        },
      }),
    onSuccess: () => {
      toast.success("Banner salvo");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "banners"] });
      qc.invalidateQueries({ queryKey: ["member", "banners"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Banner excluído");
      qc.invalidateQueries({ queryKey: ["admin", "banners"] });
      qc.invalidateQueries({ queryKey: ["member", "banners"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6 px-4 sm:px-0 max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Banners</h1>
          <p className="text-sm text-muted-foreground">
            Banners exibidos no topo da página Início dos membros.
          </p>
        </div>
        <Link
          to="/admin/banners/novo"
          className="btn-primary flex items-center gap-2 whitespace-nowrap"
        >
          <Plus size={16} /> Novo banner
        </Link>
      </div>

      <div className="grid gap-3 max-w-full">
        {banners.map((b) => (
          <div key={b.id} className="surface-card p-4 flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            {/* LINHA 1 MOBILE / ESQUERDA DESKTOP: THUMB + NOME */}
            <div className="flex items-start gap-4 min-w-0 flex-1">
              <div className="h-16 w-32 sm:h-16 sm:w-32 shrink-0 overflow-hidden rounded-lg bg-surface-3">
                {b.image_url && (
                  <img
                    src={resolvedUrls[b.image_url] || b.image_url}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    alt=""
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[15px] sm:text-base line-clamp-2 sm:truncate">{b.title || "(sem título)"}</p>
                {/* METADADOS HIDDEN NO MOBILE AQUI, APARECE NA LINHA 2 */}
                <p className="hidden sm:block text-xs text-muted-foreground truncate">
                  {b.placement === "module" ? "Área Principal" : "Início (Home)"} · Posição {b.position} · {b.active ? "Ativo" : "Inativo"}
                  {b.link_url ? " · com link" : ""}
                </p>
              </div>
            </div>

            {/* LINHA 2 MOBILE: METADADOS */}
            <div className="sm:hidden flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>{b.placement === "module" ? "Área Principal" : "Home"}</span>
              <span>·</span>
              <span>Posição {b.position}</span>
              <span>·</span>
              <span className={b.active ? "text-primary" : "text-destructive"}>
                {b.active ? "Ativo" : "Inativo"}
              </span>
              {b.link_url && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-0.5"><ExternalLink size={10} /> Link</span>
                </>
              )}
            </div>

            {/* LINHA 3 MOBILE / DIREITA DESKTOP: AÇÕES */}
            <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-2 shrink-0 mt-2 sm:mt-0">
              {b.link_url && (
                <a
                  href={b.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary h-9 px-3 text-xs flex items-center justify-center gap-2 col-span-2 sm:col-auto"
                  title="Abrir link"
                >
                  <ExternalLink size={14} /> <span className="sm:hidden">Ver Link</span>
                </a>
              )}
              <Link 
                to="/admin/banners/$id/editar" 
                params={{ id: b.id }} 
                className="btn-secondary h-9 px-3 text-xs flex items-center justify-center gap-2"
              >
                <Pencil size={14} /> Editar
              </Link>
              <button
                className="btn-secondary h-9 px-3 text-xs text-destructive flex items-center justify-center gap-2"
                onClick={() => {
                  if (confirm("Excluir este banner?")) remove.mutate(b.id);
                }}
              >
                <Trash2 size={14} /> Excluir
              </button>
            </div>
          </div>
        ))}
        {banners.length === 0 && (
          <p className="text-muted-foreground text-center py-8">Nenhum banner cadastrado.</p>
        )}
      </div>
    </div>
  );
}

