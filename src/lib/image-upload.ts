import { supabase } from "@/integrations/supabase/client";

const MAX_DIMENSION = 1400;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const WEB_SAFE = /^image\/(jpeg|jpg|png|webp|gif)$/i;

function randomId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number } | null> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file);
      return { source: bmp, width: bmp.width, height: bmp.height };
    } catch {
      /* fall through */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Re-encodes any browser-decodable image (incl. HEIC on Safari/iOS) to JPEG
 * and shrinks it, so photos taken on phones always upload and always render.
 */
export async function prepareProfilePhoto(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    throw new Error("Selecione um arquivo de imagem (JPG, PNG, WEBP ou HEIC).");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("A imagem é muito grande. Envie uma foto de até 25 MB.");
  }

  const original = () => {
    if (WEB_SAFE.test(file.type)) {
      const ext = file.type.toLowerCase().includes("png")
        ? "png"
        : file.type.toLowerCase().includes("webp")
          ? "webp"
          : file.type.toLowerCase().includes("gif")
            ? "gif"
            : "jpg";
      return { blob: file as Blob, contentType: file.type, ext };
    }
    throw new Error("Não conseguimos processar essa imagem neste dispositivo. Salve a foto como JPG (ou tire um print) e envie novamente.");
  };

  const decoded = await decode(file);
  if (!decoded) return original();

  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(decoded.width, decoded.height));
    const w = Math.max(1, Math.round(decoded.width * scale));
    const h = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original();
    ctx.drawImage(decoded.source, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob || blob.size === 0) return original();
    return { blob, contentType: "image/jpeg", ext: "jpg" };
  } catch {
    return original();
  } finally {
    if (typeof ImageBitmap !== "undefined" && decoded.source instanceof ImageBitmap) decoded.source.close();
  }
}

/** Uploads a profile photo to the storage folder the RLS policy expects. */
export async function uploadDirectoryPhoto(file: File, folder: string): Promise<string> {
  const { blob, contentType, ext } = await prepareProfilePhoto(file);
  const path = `directory/${folder}/${randomId()}.${ext}`;

  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    throw new Error("Sua sessão expirou. Faça login novamente e tente enviar a foto.");
  }

  const { error: upErr } = await supabase.storage
    .from("module-covers")
    .upload(path, blob, { cacheControl: "3600", upsert: false, contentType });
  if (upErr) {
    const msg = /policy|unauthorized|403/i.test(upErr.message)
      ? "Sem permissão para enviar a foto. Faça login novamente e tente de novo."
      : `Falha ao enviar a foto: ${upErr.message}`;
    throw new Error(msg);
  }

  return `storage://module-covers/${path}`;
}
