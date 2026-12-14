import { z } from "zod";

export const directoryProfileInput = z.object({
  id: z.string().uuid().optional(),
  user_id: z.string().uuid().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),

  full_name: z.string().trim().min(2).max(120),

  profession: z.string().trim().max(200).default(""),

  company: z.string().trim().max(120).default(""),

  city: z.string().trim().max(80).default(""),

  state: z.string().trim().max(2).default(""),

  photo_url: z.string().trim().max(2000).nullable().optional(),

  pitch: z.string().trim().max(500).default(""),

  presentation: z.string().trim().max(5000).default(""),

  problem_solved: z.string().trim().max(2000).default(""),

  audience: z.string().trim().max(2000).default(""),

  /*
    Cada serviço pode conter uma descrição completa.
    O limite anterior de 80 caracteres era pequeno demais
    para o novo formato dos perfis.
  */
  services: z.array(z.string().trim().max(500)).max(20).default([]),

  products: z.array(z.string().trim().max(300)).max(20).default([]),

  differentials: z.string().trim().max(2000).default(""),

  service_format: z.enum(["online", "presencial", "ambos"]).default("online"),

  whatsapp: z.string().trim().max(30).default(""),

  instagram: z.string().trim().max(300).default(""),

  linkedin: z.string().trim().max(300).default(""),

  tiktok: z.string().trim().max(300).default(""),

  facebook: z.string().trim().max(300).default(""),

  website: z.string().trim().max(500).default(""),

  video_url: z.string().trim().max(1000).default(""),

  status: z.enum(["pending", "approved", "blocked"]).optional(),

  featured: z.boolean().optional(),

  position: z.number().int().min(0).optional(),
});

export const saveDirectoryProfileInput = z.object({
  category_id: z.string().uuid().nullable().optional(),

  full_name: z.string().trim().min(2).max(120),

  profession: z.string().trim().max(200).default(""),

  company: z.string().trim().max(120).default(""),

  city: z.string().trim().max(80).default(""),

  state: z.string().trim().max(2).default(""),

  photo_url: z.string().trim().max(2000).nullable().optional(),

  pitch: z.string().trim().max(500).default(""),

  presentation: z.string().trim().max(5000).default(""),

  problem_solved: z.string().trim().max(2000).default(""),

  audience: z.string().trim().max(2000).default(""),

  services: z.array(z.string().trim().max(500)).max(20).default([]),

  products: z.array(z.string().trim().max(300)).max(20).default([]),

  differentials: z.string().trim().max(2000).default(""),

  service_format: z.enum(["online", "presencial", "ambos"]).default("online"),

  whatsapp: z.string().trim().max(30).default(""),

  instagram: z.string().trim().max(300).default(""),

  linkedin: z.string().trim().max(300).default(""),

  tiktok: z.string().trim().max(300).default(""),

  facebook: z.string().trim().max(300).default(""),

  website: z.string().trim().max(500).default(""),

  video_url: z.string().trim().max(1000).default(""),
});

export const directoryCategoryInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(80),
  position: z.number().int().min(0).default(0),
});

export const idInput = z.object({
  id: z.string().uuid(),
});

export const statusInput = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "blocked"]),
});

export const featuredInput = z.object({
  id: z.string().uuid(),
  featured: z.boolean(),
});
