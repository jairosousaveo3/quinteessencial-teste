/**
 * Capas neutras padrão (white label).
 * Servidas localmente em /public/defaults e usadas como placeholder quando
 * um módulo não possui capa própria ou quando a capa salva não resolve.
 * O cliente pode substituir a imagem do módulo normalmente pelo admin.
 */
export const DEFAULT_MODULE_COVERS = [
  "/defaults/module-01.webp",
  "/defaults/module-02.webp",
  "/defaults/module-03.webp",
  "/defaults/special-content.webp",
] as const;

export const FALLBACK_MODULE_COVER = DEFAULT_MODULE_COVERS[0];

/** Retorna a capa informada ou um placeholder neutro (nunca imagem quebrada). */
export function moduleCoverOrFallback(url: string | null | undefined): string {
  return url && url.trim() ? url : FALLBACK_MODULE_COVER;
}

/** Handler de onError para <img>: troca para o placeholder neutro uma única vez. */
export function handleCoverError(event: { currentTarget: HTMLImageElement }) {
  const img = event.currentTarget;
  if (img.dataset["fallbackApplied"]) return;
  img.dataset["fallbackApplied"] = "true";
  img.src = FALLBACK_MODULE_COVER;
}
