import type { Database } from "@/integrations/supabase/types";

export type DirectoryProfile = Database["public"]["Tables"]["directory_profiles"]["Row"];
export type DirectoryCategory = Database["public"]["Tables"]["directory_categories"]["Row"];
export type DirectoryStatus = Database["public"]["Enums"]["directory_status"];

export const SERVICE_FORMATS = [
  { value: "online", label: "Online" },
  { value: "presencial", label: "Presencial" },
  { value: "ambos", label: "Online e Presencial" },
] as const;

export const STATUS_LABEL: Record<DirectoryStatus, string> = {
  pending: "pendente",
  approved: "aprovado",
  blocked: "bloqueado",
};

export const UF = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

export function formatList(v: string): string[] {
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export function onlyDigits(v: string) {
  return (v || "").replace(/\D/g, "");
}

export function whatsappLink(raw: string) {
  const digits = onlyDigits(raw);
  if (!digits) return null;
  const withCountry = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${withCountry}`;
}

export function instagramLink(raw: string) {
  const v = (raw || "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://instagram.com/${v.replace(/^@/, "")}`;
}

export function linkedinLink(raw: string) {
  const v = (raw || "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://linkedin.com/in/${v.replace(/^@/, "").replace(/^linkedin\.com\//i, "")}`;
}

export function tiktokLink(raw: string) {
  const v = (raw || "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://tiktok.com/@${v.replace(/^@/, "")}`;
}

export function facebookLink(raw: string) {
  const v = (raw || "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://facebook.com/${v.replace(/^@/, "").replace(/^facebook\.com\//i, "")}`;
}

export function websiteLink(raw: string) {
  const v = (raw || "").trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

/** Converte um link de vídeo (YouTube, Vimeo, Google Drive, etc.) em URL de incorporação. */
export function videoEmbedUrl(raw?: string | null): string | null {
  const v = (raw || "").trim();
  if (!v) return null;
  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;

  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;

  const drive = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([a-zA-Z0-9_-]{10,})/);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;

  const loom = url.match(/loom\.com\/share\/([a-zA-Z0-9]+)/);
  if (loom) return `https://www.loom.com/embed/${loom[1]}`;

  return url;
}

export function initialsOf(name: string) {
  return (name || "?")
    .split(" ")
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Thumbnail (poster) de um link de vídeo, quando possível. */
export function videoThumbnailUrl(raw?: string | null): string | null {
  const v = (raw || "").trim();
  if (!v) return null;
  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/,
  );
  if (yt) return `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`;
  const drive = url.match(
    /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([a-zA-Z0-9_-]{10,})/,
  );
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w640`;
  return null;
}

export function locationOf(p: Pick<DirectoryProfile, "city" | "state">) {
  return [p.city, p.state].filter(Boolean).join(" · ");
}

/**
 * Critério de destaque nos Aliados.
 * O selo "Destaque" é concedido por MÉRITO DE COMPLETUDE do anúncio:
 * quanto mais informação útil o profissional oferece à comunidade,
 * maior a pontuação. A partir de 85% o perfil recebe o selo.
 * O admin ainda pode destacar manualmente (campo `featured`).
 */
export const HIGHLIGHT_THRESHOLD = 85;

type CompletenessField = { key: string; label: string; weight: number; filled: boolean };

const has = (v?: string | null) => Boolean((v ?? "").trim());

export function completenessFields(p: Partial<DirectoryProfile>): CompletenessField[] {
  return [
    { key: "photo_url", label: "Foto de perfil", weight: 15, filled: has(p.photo_url) },
    { key: "profession", label: "Profissão", weight: 8, filled: has(p.profession) },
    { key: "category_id", label: "Categoria", weight: 7, filled: has(p.category_id) },
    { key: "pitch", label: "Pitch de vendas", weight: 12, filled: (p.pitch ?? "").trim().length >= 20 },
    { key: "presentation", label: "Apresentação", weight: 12, filled: (p.presentation ?? "").trim().length >= 80 },
    { key: "problem_solved", label: "Problema que resolve", weight: 8, filled: has(p.problem_solved) },
    { key: "audience", label: "Público que atende", weight: 6, filled: has(p.audience) },
    { key: "services", label: "Serviços (mín. 2)", weight: 10, filled: (p.services ?? []).length >= 2 },
    { key: "differentials", label: "Diferenciais", weight: 6, filled: has(p.differentials) },
    { key: "location", label: "Cidade e estado", weight: 6, filled: has(p.city) && has(p.state) },
    { key: "whatsapp", label: "WhatsApp", weight: 6, filled: has(p.whatsapp) },
    {
      key: "social",
      label: "Ao menos 1 rede social ou site",
      weight: 4,
      filled: [p.instagram, p.linkedin, p.tiktok, p.facebook, p.website].some(has),
    },
  ];
}

export function profileCompleteness(p: Partial<DirectoryProfile>): number {
  const fields = completenessFields(p);
  const total = fields.reduce((s, f) => s + f.weight, 0);
  const score = fields.reduce((s, f) => s + (f.filled ? f.weight : 0), 0);
  return Math.round((score / total) * 100);
}

export function missingForHighlight(p: Partial<DirectoryProfile>): string[] {
  return completenessFields(p)
    .filter((f) => !f.filled)
    .map((f) => f.label);
}

export function isHighlighted(p: Partial<DirectoryProfile> & { featured?: boolean }): boolean {
  return Boolean(p.featured) || profileCompleteness(p) >= HIGHLIGHT_THRESHOLD;
}
