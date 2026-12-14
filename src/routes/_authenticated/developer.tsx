import { createFileRoute, Outlet, Link, redirect } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getPlatformSettings } from "@/lib/admin.functions";
import { Route as AuthRoute } from "./route";
import { cn } from "@/lib/utils";
import { Shield, Layout, Palette, Mail, Globe, Save, Loader2, Info, Upload, Trash2, Globe2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePlatformSettings } from "@/lib/admin.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { resolveStorageUrl } from "@/lib/storage-url";
import { AdminField } from "@/components/admin/admin-form-layout";
import {
  resolveNavigationLabels,
  resolveNavigationSubtitles,
  NAV_LABEL_DEFAULTS,
  NAV_SUBTITLE_DEFAULTS,
  type NavLabelKey,
  type NavSubtitleKey,
} from "@/hooks/use-navigation-labels";
import { BRANDING_DEFAULTS } from "@/hooks/use-platform-settings";

export const developerSettingsQuery = queryOptions({
  queryKey: ["admin", "platform-settings"],
  queryFn: async () => {
    const settings = await getPlatformSettings();
    return settings as any;
  },
});

export const Route = createFileRoute("/_authenticated/developer")({
  ssr: false,
  component: DeveloperLayout,
  head: () => ({ meta: [{ title: "Configuração Master — Developer" }] }),
});

function DeveloperLayout() {
  const ctx = AuthRoute.useRouteContext() as any;
  const roles = ctx?.roles || [];
  const isDeveloper = roles.some((r: any) => r.role === "developer");

  if (!isDeveloper) {
    throw redirect({ to: "/inicio" });
  }
  
  return (
    <AppShell breadcrumbs={[{ label: "Developer", to: "/developer" }, { label: "Configuração da Plataforma" }]}>
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Shield className="text-primary" /> Configuração Master
            </h1>
            <p className="text-muted-foreground mt-1">Gerenciamento de identidade white-label da instalação.</p>
          </div>
        </div>

        <DeveloperSettings />
      </div>
    </AppShell>
  );
}

const NAV_FIELDS: { name: NavLabelKey; label: string; hint: string }[] = [
  { name: "nav_inicio_label", label: "Início", hint: "Rota interna: /inicio" },
  { name: "nav_modulo_principal_label", label: "Módulo principal", hint: "Rota interna: /meus-conteudos" },
  { name: "nav_sessao_especial_label", label: "Sessão especial", hint: "Rota interna: /sessao-extra" },
  { name: "nav_parceiros_label", label: "Diretório / parceiros", hint: "Rota interna: /profissionais" },
  { name: "nav_consultoria_label", label: "Consultoria", hint: "Rota interna: /consultoria" },
  { name: "nav_mentoria_grupo_label", label: "Mentoria em grupo", hint: "Rota interna: /mentoria-grupo" },
  { name: "nav_mentoria_individual_label", label: "Mentoria individual", hint: "Rota interna: /mentoria-individual" },
  { name: "nav_eventos_label", label: "Eventos", hint: "Rota interna: /eventos" },
  { name: "nav_afiliados_label", label: "Embaixadores / afiliados", hint: "Rota interna: /embaixadores" },
  { name: "nav_aulas_materiais_label", label: "Aulas e materiais", hint: "Usado nas listagens administrativas de conteúdo" },
  { name: "nav_admin_label", label: "Painel administrativo", hint: "Rota interna: /admin" },
];
const SUBTITLE_FIELDS: { name: NavSubtitleKey; label: string }[] = [
  { name: "nav_modulo_principal_subtitle", label: "Subtítulo — Área principal" },
  { name: "nav_sessao_especial_subtitle", label: "Subtítulo — Sessão especial" },
  { name: "nav_parceiros_subtitle", label: "Subtítulo — Parceiros" },
  { name: "nav_consultoria_subtitle", label: "Subtítulo — Consultoria" },
  { name: "nav_mentoria_grupo_subtitle", label: "Subtítulo — Mentoria em grupo" },
  { name: "nav_mentoria_individual_subtitle", label: "Subtítulo — Mentoria individual" },
  { name: "nav_eventos_subtitle", label: "Subtítulo — Eventos" },
  { name: "nav_afiliados_subtitle", label: "Subtítulo — Afiliados" },
  { name: "nav_aulas_materiais_subtitle", label: "Subtítulo — Aulas e materiais" },
];


function DeveloperSettings() {
  const { data: settings } = useSuspenseQuery(developerSettingsQuery);
  const s = settings as any;
  
  const [form, setForm] = useState({
    platform_name: s?.platform_name || BRANDING_DEFAULTS.platform_name,
    platform_short_name: s?.platform_short_name || BRANDING_DEFAULTS.platform_short_name,
    sidebar_name: s?.sidebar_name || BRANDING_DEFAULTS.sidebar_name,
    logo_url: s?.logo_url || "",
    favicon_url: s?.favicon_url || "",
    primary_color: s?.primary_color || BRANDING_DEFAULTS.primary_color,
    secondary_color: s?.secondary_color || BRANDING_DEFAULTS.secondary_color,
    accent_color: s?.accent_color || BRANDING_DEFAULTS.accent_color,
    background_color: s?.background_color || BRANDING_DEFAULTS.background_color,
    surface_color: s?.surface_color || BRANDING_DEFAULTS.surface_color,
    text_color: s?.text_color || BRANDING_DEFAULTS.text_color,
    muted_text_color: s?.muted_text_color || BRANDING_DEFAULTS.muted_text_color,
    login_title: s?.login_title || BRANDING_DEFAULTS.login_title,
    login_subtitle: s?.login_subtitle || BRANDING_DEFAULTS.login_subtitle,
    support_email: s?.support_email || "",
    website_url: s?.website_url || "",
    copyright_text: s?.copyright_text || BRANDING_DEFAULTS.copyright_text,
    ...resolveNavigationLabels(s),
    ...resolveNavigationSubtitles(s),
  });

  const qc = useQueryClient();
  const updateSettings = useServerFn(updatePlatformSettings);

  const mutation = useMutation({
    mutationFn: (data: any) => updateSettings({ data }),
    onSuccess: () => {
      toast.success("Configurações atualizadas com sucesso!");
      qc.invalidateQueries({ queryKey: ["platform-settings"] });
      qc.invalidateQueries({ queryKey: ["admin", "platform-settings"] });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Erro ao atualizar configurações.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-20">
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Identidade */}
        <div className="surface-card p-6 space-y-6">
          <div className="flex items-center gap-2 text-primary border-b border-border pb-4 mb-2">
            <Layout size={20} />
            <h2 className="font-bold text-lg">Identidade Visual</h2>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Nome da Plataforma (Full)</label>
              <input name="platform_name" value={form.platform_name} onChange={handleChange} className="input-field" placeholder="Ex: Sua Plataforma" required />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Nome Curto</label>
              <input name="platform_short_name" value={form.platform_short_name} onChange={handleChange} className="input-field" placeholder="Ex: Plataforma" required />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Nome na Sidebar (Compacto)</label>
              <input name="sidebar_name" value={form.sidebar_name} onChange={handleChange} className="input-field" placeholder="Ex: Sua Plataforma" required />
            </div>

            <BrandingUpload 
              label="Logo da Plataforma"
              value={form.logo_url}
              path="logo"
              onChange={(url) => setForm(prev => ({ ...prev, logo_url: url }))}
            />

            <BrandingUpload 
              label="Favicon (Aba do Navegador)"
              value={form.favicon_url}
              path="favicon"
              onChange={(url) => setForm(prev => ({ ...prev, favicon_url: url }))}
              accept=".ico,.png,.svg"
            />
          </div>
        </div>

        {/* Cores */}
        <div className="surface-card p-6 space-y-6">
          <div className="flex items-center gap-2 text-primary border-b border-border pb-4 mb-2">
            <Palette size={20} />
            <h2 className="font-bold text-lg">Cores e Tema</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <ColorInput label="Cor Principal" name="primary_color" value={form.primary_color} onChange={handleChange} />
            <ColorInput label="Cor Secundária" name="secondary_color" value={form.secondary_color} onChange={handleChange} />
            <ColorInput label="Destaque (Accent)" name="accent_color" value={form.accent_color} onChange={handleChange} />
            <ColorInput label="Fundo (Background)" name="background_color" value={form.background_color} onChange={handleChange} />
            <ColorInput label="Superfície (Card)" name="surface_color" value={form.surface_color} onChange={handleChange} />
            <ColorInput label="Texto Principal" name="text_color" value={form.text_color} onChange={handleChange} />
            <ColorInput label="Texto Mudo (Muted)" name="muted_text_color" value={form.muted_text_color} onChange={handleChange} />
          </div>

          <div className="bg-surface-2 p-4 rounded-xl border border-border mt-4">
            <p className="text-xs font-bold mb-2 flex items-center gap-2">
              <Info size={12} className="text-primary" /> Preview de Estilo
            </p>
            <div className="space-y-3">
              <div className="p-3 rounded-lg border border-border" style={{ backgroundColor: form.surface_color, color: form.text_color }}>
                <p className="font-bold text-sm">Título do Card</p>
                <p className="text-xs mt-1" style={{ color: form.muted_text_color }}>Este é um texto secundário para teste de contraste.</p>
                <button type="button" className="mt-2 px-3 py-1 rounded-md text-[10px] font-bold" style={{ backgroundColor: form.primary_color, color: form.background_color }}>
                  Botão Ação
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Login */}
        <div className="surface-card p-6 space-y-6">
          <div className="flex items-center gap-2 text-primary border-b border-border pb-4 mb-2">
            <Layout size={20} />
            <h2 className="font-bold text-lg">Tela de Login</h2>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Título de Login</label>
              <input name="login_title" value={form.login_title} onChange={handleChange} className="input-field" required />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subtítulo de Login</label>
              <textarea name="login_subtitle" value={form.login_subtitle} onChange={handleChange} className="input-field h-24 py-2 resize-none" required />
            </div>
          </div>
        </div>

        {/* Navegação e nomenclaturas */}
        <div className="surface-card p-6 space-y-6 lg:col-span-2">
          <div className="flex items-center gap-2 text-primary border-b border-border pb-4 mb-2">
            <Globe2 size={20} />
            <div>
              <h2 className="font-bold text-lg">Navegação e nomenclaturas</h2>
              <p className="text-xs text-muted-foreground font-normal">
                Personalize os nomes exibidos nos menus e áreas da plataforma sem alterar a estrutura interna do sistema.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {NAV_FIELDS.map((f) => (
              <div key={f.name} className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{f.label}</label>
                <input
                  name={f.name}
                  value={(form as any)[f.name] ?? ""}
                  onChange={handleChange}
                  className="input-field"
                  placeholder={NAV_LABEL_DEFAULTS[f.name]}
                />
                <p className="text-[10px] text-muted-foreground">{f.hint}</p>
              </div>
            ))}
          </div>

          {/* Subseção: Textos das áreas */}
          <div className="pt-2 border-t border-border">
            <h3 className="font-bold text-sm uppercase tracking-wider text-primary mt-4">Textos das áreas</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Subtítulos exibidos abaixo do título de cada área. Campos vazios voltam ao texto neutro padrão.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {SUBTITLE_FIELDS.map((f) => (
                <div key={f.name} className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{f.label}</label>
                  <input
                    name={f.name}
                    value={(form as any)[f.name] ?? ""}
                    onChange={handleChange}
                    className="input-field"
                    placeholder={NAV_SUBTITLE_DEFAULTS[f.name]}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
              {mutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              Salvar nomenclaturas
            </button>
            <p className="text-[10px] text-muted-foreground">
              Campos vazios voltam ao nome padrão. Rotas e identificadores internos não mudam.
            </p>
          </div>
        </div>

        {/* Informações Extras */}
        <div className="surface-card p-6 space-y-6">
          <div className="flex items-center gap-2 text-primary border-b border-border pb-4 mb-2">
            <Globe size={20} />
            <h2 className="font-bold text-lg">Informações Gerais</h2>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">E-mail de Suporte</label>
              <input name="support_email" type="email" value={form.support_email} onChange={handleChange} className="input-field" placeholder="contato@exemplo.com" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Website Oficial</label>
              <input name="website_url" value={form.website_url} onChange={handleChange} className="input-field" placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Copyright Texto</label>
              <input name="copyright_text" value={form.copyright_text} onChange={handleChange} className="input-field" required />
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-8 right-8 z-50">
        <button 
          type="submit" 
          disabled={mutation.isPending}
          className="btn-primary flex items-center gap-2 shadow-2xl h-14 px-8 text-base"
        >
          {mutation.isPending ? <Loader2 className="animate-spin" /> : <Save size={20} />}
          Salvar Configurações
        </button>
      </div>
    </form>
  );
}

function ColorInput({ label, name, value, onChange }: { label: string; name: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</label>
      <div className="flex gap-2">
        <div className="h-11 w-11 shrink-0 rounded-lg border border-border shadow-inner" style={{ backgroundColor: value }} />
        <input 
          name={name} 
          value={value} 
          onChange={onChange} 
          className="input-field h-11 text-xs font-mono" 
          placeholder="#RRGGBB" 
          required 
        />
      </div>
    </div>
  );
}

function BrandingUpload({ 
  label, 
  value, 
  onChange, 
  path,
  accept = "image/png,image/jpeg,image/webp,image/svg+xml" 
}: { 
  label: string; 
  value: string; 
  onChange: (url: string) => void;
  path: 'logo' | 'favicon';
  accept?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [showUrl, setShowUrl] = useState(false);

  useEffect(() => {
    if (!value) {
      setPreview(null);
      return;
    }
    if (value.startsWith('storage://')) {
      // Branding bucket is private, use dedicated endpoints for controlled public delivery
      const timestamp = Date.now();
      const endpoint = path === 'logo' ? '/api/branding/logo' : '/api/branding/favicon';
      setPreview(`${endpoint}?v=${timestamp}`);
    } else {
      setPreview(value);
    }
  }, [value, path]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation
    const isFavicon = path === 'favicon';
    const maxSize = isFavicon ? 1024 * 1024 : 2 * 1024 * 1024; // 1MB or 2MB
    
    if (file.size > maxSize) {
      toast.error(`Arquivo muito grande. Limite: ${maxSize / (1024 * 1024)}MB`);
      return;
    }

    const allowedLogoTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    const allowedFaviconTypes = ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon', 'image/svg+xml'];
    const allowedTypes = isFavicon ? allowedFaviconTypes : allowedLogoTypes;

    if (!allowedTypes.includes(file.type)) {
      toast.error(`Formato inválido. Permitidos: ${allowedTypes.join(', ')}`);
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${path}/${crypto.randomUUID()}.${ext}`;
      const bucket = 'platform-branding';
      const fullPath = fileName;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(fullPath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Save internal path instead of public URL
      const storageUrl = `storage://${bucket}/${fullPath}`;
      
      onChange(storageUrl);
      toast.success(`${path === 'logo' ? 'Logo' : 'Favicon'} enviado com sucesso!`);
    } catch (err: any) {
      toast.error(err.message || 'Erro no upload');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AdminField label={label}>
      <div className="space-y-3">
        {preview && (
          <div className="relative group w-fit">
            <div className={cn(
              "rounded-lg border border-border bg-surface-2 overflow-hidden flex items-center justify-center p-2",
              path === 'favicon' ? "h-12 w-12" : "h-24 min-w-[100px]"
            )}>
              <img src={preview} alt="Preview" className="max-h-full max-w-full object-contain" />
            </div>
            <button 
              type="button"
              onClick={() => onChange("")}
              className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <label className={cn(
            "flex items-center gap-2 px-4 py-2 bg-surface-3 hover:bg-surface-2 border border-border rounded-lg cursor-pointer transition-colors text-xs font-bold",
            uploading && "opacity-50 pointer-events-none"
          )}>
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? 'Enviando...' : 'Upload'}
            <input type="file" className="hidden" accept={accept} onChange={handleUpload} disabled={uploading} />
          </label>

          <button
            type="button"
            onClick={() => setShowUrl(!showUrl)}
            className="flex items-center gap-2 px-4 py-2 bg-surface-3 hover:bg-surface-2 border border-border rounded-lg transition-colors text-xs font-bold"
          >
            <Globe2 size={14} />
            URL Externa
          </button>
        </div>

        {showUrl && (
          <div className="space-y-1 animate-in fade-in slide-in-from-top-2 duration-200">
            <input 
              type="text" 
              className="input-field h-10 text-xs" 
              placeholder="https://..."
              value={value.startsWith('storage://') ? '' : value}
              onChange={(e) => onChange(e.target.value)}
            />
            <p className="text-[10px] text-muted-foreground">Insira uma URL segura (https://).</p>
          </div>
        )}
      </div>
    </AdminField>
  );
}
