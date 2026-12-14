import { queryOptions, useQuery } from "@tanstack/react-query";
import { getPlatformSettings } from "@/lib/admin.functions";
import { useEffect } from "react";

/** Neutral white-label defaults — single source of truth for branding fallbacks. */
export const BRANDING_DEFAULTS = {
  platform_name: "Sua Plataforma",
  platform_short_name: "Plataforma",
  sidebar_name: "Sua Plataforma",
  login_title: "Bem-vindo",
  login_subtitle: "Acesse sua área de membros",
  support_email: "",
  website_url: "",
  copyright_text: "Todos os direitos reservados",
  primary_color: "#c9a84c",
  secondary_color: "#1a1a1a",
  accent_color: "#f0d78c",
  background_color: "#0d0d0d",
  surface_color: "#1a1a1a",
  text_color: "#f5f0e0",
  muted_text_color: "#b8b8b8",
} as const;

const DEFAULT_FAVICON = "/favicon.ico";

export const platformSettingsQuery = queryOptions({
  queryKey: ["platform-settings"],
  queryFn: async () => {
    try {
      const settings = await getPlatformSettings();
      return (settings as any) || null;
    } catch (e) {
      console.error("[usePlatformSettings] Error in queryFn:", e);
      return null;
    }
  },
  staleTime: 1000 * 60 * 5, // 5 minutes
});

/** Resolves a stored branding value (external https URL or storage:// path) to a usable src. */
export function resolveBrandingAsset(value: string | null | undefined, kind: "logo" | "favicon") {
  if (!value) return null;
  if (value.startsWith("storage://platform-branding/")) {
    return kind === "logo" ? "/api/branding/logo" : "/api/branding/favicon";
  }
  return value;
}

const isHex = (v: unknown): v is string => typeof v === "string" && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v.trim());

export function usePlatformSettings() {
  const { data: settings } = useQuery(platformSettingsQuery);

  useEffect(() => {
    const s = (settings as any) || {};
    const root = document.documentElement;

    const apply = (cssVar: string, value: unknown, fallback: string) => {
      root.style.setProperty(cssVar, isHex(value) ? value.trim() : fallback);
    };

    apply("--primary", s.primary_color, BRANDING_DEFAULTS.primary_color);
    apply("--ring", s.primary_color, BRANDING_DEFAULTS.primary_color);
    apply("--secondary", s.secondary_color, BRANDING_DEFAULTS.secondary_color);
    apply("--accent", s.accent_color, BRANDING_DEFAULTS.accent_color);
    apply("--background", s.background_color, BRANDING_DEFAULTS.background_color);
    apply("--surface-2", s.surface_color, BRANDING_DEFAULTS.surface_color);
    apply("--card", s.surface_color, BRANDING_DEFAULTS.surface_color);
    apply("--popover", s.surface_color, BRANDING_DEFAULTS.surface_color);
    apply("--foreground", s.text_color, BRANDING_DEFAULTS.text_color);
    apply("--card-foreground", s.text_color, BRANDING_DEFAULTS.text_color);
    apply("--muted-foreground", s.muted_text_color, BRANDING_DEFAULTS.muted_text_color);

    // Favicon (falls back to the neutral local icon)
    let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = resolveBrandingAsset(s.favicon_url, "favicon") ?? DEFAULT_FAVICON;
  }, [settings]);

  const s = settings as any;
  const platformName = s?.platform_name || BRANDING_DEFAULTS.platform_name;

  return {
    settings: s,
    platformName,
    platformShortName: s?.platform_short_name || BRANDING_DEFAULTS.platform_short_name,
    sidebarName: s?.sidebar_name || BRANDING_DEFAULTS.sidebar_name,
    logoUrl: s?.logo_url || null,
    faviconUrl: s?.favicon_url || null,
    loginTitle: s?.login_title || BRANDING_DEFAULTS.login_title,
    loginSubtitle: s?.login_subtitle || BRANDING_DEFAULTS.login_subtitle,
    supportEmail: s?.support_email || BRANDING_DEFAULTS.support_email,
    websiteUrl: s?.website_url || BRANDING_DEFAULTS.website_url,
    copyrightText: s?.copyright_text || BRANDING_DEFAULTS.copyright_text,
  };
}
