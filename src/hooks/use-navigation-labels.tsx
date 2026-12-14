import { usePlatformSettings } from "@/hooks/use-platform-settings";

/**
 * Fonte única dos nomes exibidos na navegação (white label).
 * Estes valores são APENAS labels de interface: rotas, tabelas, enums,
 * queryKeys e demais identificadores técnicos permanecem inalterados.
 */
export const NAV_LABEL_DEFAULTS = {
  nav_inicio_label: "Início",
  nav_modulo_principal_label: "Área Principal",
  nav_sessao_especial_label: "Sessão Especial",
  nav_parceiros_label: "Parceiros",
  nav_consultoria_label: "Consultoria",
  nav_mentoria_grupo_label: "Mentoria em Grupo",
  nav_mentoria_individual_label: "Mentoria Individual",
  nav_eventos_label: "Eventos",
  nav_afiliados_label: "Afiliados",
  nav_aulas_materiais_label: "Aulas e Materiais",
  nav_admin_label: "Painel Administrativo",
} as const;

export type NavLabelKey = keyof typeof NAV_LABEL_DEFAULTS;
export type NavigationLabels = Record<NavLabelKey, string>;

/** Subtítulos estruturais das áreas (white label). Textos neutros por padrão. */
export const NAV_SUBTITLE_DEFAULTS = {
  nav_modulo_principal_subtitle: "Conteúdos e materiais principais da plataforma.",
  nav_sessao_especial_subtitle: "Conteúdos e encontros especiais para membros.",
  nav_parceiros_subtitle: "Conheça profissionais e parceiros da comunidade.",
  nav_consultoria_subtitle: "Acesse conteúdos, materiais e orientações de consultoria.",
  nav_mentoria_grupo_subtitle: "Conteúdos e encontros destinados à experiência em grupo.",
  nav_mentoria_individual_subtitle: "Conteúdos e materiais do acompanhamento individual.",
  nav_eventos_subtitle: "Confira os próximos encontros e eventos.",
  nav_afiliados_subtitle: "Informações e recursos do programa de indicação.",
  nav_aulas_materiais_subtitle: "Acesse aulas, arquivos e materiais complementares.",
} as const;

export type NavSubtitleKey = keyof typeof NAV_SUBTITLE_DEFAULTS;
export type NavigationSubtitles = Record<NavSubtitleKey, string>;

export function resolveNavigationLabels(settings: any): NavigationLabels {
  const out = {} as NavigationLabels;
  (Object.keys(NAV_LABEL_DEFAULTS) as NavLabelKey[]).forEach((key) => {
    const value = settings?.[key];
    out[key] = typeof value === "string" && value.trim() ? value.trim() : NAV_LABEL_DEFAULTS[key];
  });
  return out;
}

export function resolveNavigationSubtitles(settings: any): NavigationSubtitles {
  const out = {} as NavigationSubtitles;
  (Object.keys(NAV_SUBTITLE_DEFAULTS) as NavSubtitleKey[]).forEach((key) => {
    const value = settings?.[key];
    out[key] = typeof value === "string" && value.trim() ? value.trim() : NAV_SUBTITLE_DEFAULTS[key];
  });
  return out;
}

export function useNavigationLabels(): NavigationLabels {
  const { settings } = usePlatformSettings();
  return resolveNavigationLabels(settings);
}

export function useNavigationSubtitles(): NavigationSubtitles {
  const { settings } = usePlatformSettings();
  return resolveNavigationSubtitles(settings);
}

/** Labels + subtítulos em uma única chamada. */
export function useAreaTexts(): NavigationLabels & NavigationSubtitles {
  const { settings } = usePlatformSettings();
  return { ...resolveNavigationLabels(settings), ...resolveNavigationSubtitles(settings) };
}

