import type { Database } from "@/integrations/supabase/types";

export type ContentType = Database["public"]["Enums"]["content_type"];

export const CONTENT_TYPE_OPTIONS: { value: ContentType; label: string }[] = [
  { value: "lesson", label: "Aula" },
  { value: "support_video", label: "Vídeo complementar" },
  { value: "pdf", label: "PDF" },
  { value: "presentation", label: "Apresentação" },
  { value: "document", label: "Documento" },
  { value: "image", label: "Imagem" },
  { value: "complementary_material", label: "Material complementar" },
];

export function contentTypeLabel(type: ContentType): string {
  return CONTENT_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
}

export function isVideoType(type: ContentType): boolean {
  return type === "lesson" || type === "support_video";
}