import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toDisplayImageUrl } from "./drive";

/**
 * Padrão preferencial para objetos no Supabase Storage:
 * storage://BUCKET/PATH
 */

function parseStorageReference(value: string): { bucket: string; path: string } | null {
  if (value.startsWith("storage://")) {
    const raw = value.slice("storage://".length);
    const slash = raw.indexOf("/");
    if (slash <= 0) return null;
    return {
      bucket: raw.slice(0, slash),
      path: raw.slice(slash + 1),
    };
  }

  // Compatibilidade com URLs legadas do Supabase Storage, inclusive signed URLs expiradas.
  // Exemplos:
  // /storage/v1/object/sign/module-covers/directory/.../photo.jpg?token=...
  // /storage/v1/object/public/module-covers/directory/.../photo.jpg
  // /storage/v1/object/authenticated/module-covers/directory/.../photo.jpg
  if (/^https?:/i.test(value)) {
    try {
      const url = new URL(value);
      const marker = "/storage/v1/object/";
      const markerIndex = url.pathname.indexOf(marker);
      if (markerIndex >= 0) {
        const remainder = url.pathname.slice(markerIndex + marker.length);
        const parts = remainder.split("/").filter(Boolean);

        // Primeiro segmento é sign/public/authenticated.
        if (parts.length >= 3 && ["sign", "public", "authenticated"].includes(parts[0])) {
          const bucket = decodeURIComponent(parts[1]);
          const path = parts.slice(2).map(decodeURIComponent).join("/");
          if (bucket && path) return { bucket, path };
        }
      }
    } catch {
      // Continua para os fallbacks abaixo.
    }
  }

  // Compatibilidade com caminhos relativos antigos.
  const knownBuckets = ["module-covers", "avatars", "content", "platform-branding"];
  for (const bucket of knownBuckets) {
    const token = `${bucket}/`;
    const idx = value.indexOf(token);
    if (idx >= 0) {
      const path = value.slice(idx + token.length).split("?")[0];
      if (path) return { bucket, path };
    }
  }

  return null;
}

async function createFreshSignedUrl(bucket: string, path: string, expiresIn: number): Promise<string | null> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);

  if (error) {
    console.error("Error creating signed URL", { bucket, path, error });
    return null;
  }

  return data.signedUrl;
}

/**
 * Transforma URL externa, storage:// ou URL legada do Supabase em uma URL utilizável.
 * URLs legadas do Supabase são normalizadas para bucket/path e recebem uma assinatura nova,
 * evitando manter tokens expirados salvos no banco.
 */
export async function resolveStorageUrl(value: string | null | undefined, expiresIn = 3600): Promise<string | null> {
  if (!value) return null;

  const storageRef = parseStorageReference(value);
  if (storageRef) {
    return createFreshSignedUrl(storageRef.bucket, storageRef.path, expiresIn);
  }

  // URLs externas que não pertencem ao Supabase Storage permanecem como estão.
  if (/^(https?:|data:|blob:)/i.test(value)) {
    return toDisplayImageUrl(value);
  }

  return toDisplayImageUrl(value);
}

/** Converte múltiplas referências em URLs assinadas. */
export async function resolveStorageUrls(values: string[], expiresIn = 3600): Promise<Record<string, string>> {
  const results: Record<string, string> = {};

  await Promise.all(
    values.filter(Boolean).map(async (value) => {
      const resolved = await resolveStorageUrl(value, expiresIn);
      if (resolved) results[value] = resolved;
    }),
  );

  return results;
}

/**
 * Hook para resolver e renovar referências do Storage sem substituir o valor persistido no banco.
 */
export function useResolvedStorageUrl(value: string | null | undefined, expiresIn = 3600): string | null {
  const [resolved, setResolved] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refresh = async () => {
      const url = await resolveStorageUrl(value, expiresIn);
      if (cancelled) return;
      setResolved(url);

      if (value && parseStorageReference(value)) {
        const refreshAfterMs = Math.max(60, expiresIn - 60) * 1000;
        timer = setTimeout(refresh, refreshAfterMs);
      }
    };

    if (!value) {
      setResolved(null);
      return () => {
        cancelled = true;
      };
    }

    void refresh();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [value, expiresIn]);

  return resolved;
}
