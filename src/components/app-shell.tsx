import { useState, type ReactNode, useEffect } from "react";
import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  Home,
  LayoutGrid,
  User,
  Store,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  HelpCircle,
  PlaySquare,
  Users,
  MessageSquare,
  Gift,
  Calendar,
  Clock,
  CheckCircle,
  Bell,
  AlertCircle,
  FileQuestion,
  Image,
  Database,
  Lock,
  PieChart,

} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Route as AuthRoute } from "@/routes/_authenticated/route";
import { BrandingLogo } from "./branding/branding-logo";
import { usePlatformSettings } from "@/hooks/use-platform-settings";
import { useNavigationLabels, type NavigationLabels } from "@/hooks/use-navigation-labels";


interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  adminOnly?: boolean;
  isSubItem?: boolean;
  parent?: string;
}

// As rotas ("to") são identificadores técnicos e NÃO mudam.
// Apenas os labels vêm da configuração white label.
function buildNav(L: NavigationLabels): NavItem[] {
  return [
    { to: "/inicio", label: L.nav_inicio_label, icon: Home },
    { to: "/meus-conteudos", label: L.nav_modulo_principal_label, icon: LayoutGrid },
    { to: "/sessao-extra", label: L.nav_sessao_especial_label, icon: PlaySquare },
    { to: "/profissionais", label: L.nav_parceiros_label, icon: Store },
    { to: "/consultoria", label: L.nav_consultoria_label, icon: MessageSquare },
    { to: "/mentoria-grupo", label: L.nav_mentoria_grupo_label, icon: Users },
    { to: "/mentoria-individual", label: L.nav_mentoria_individual_label, icon: Users },
    { to: "/eventos", label: L.nav_eventos_label, icon: Calendar },
    { to: "/embaixadores", label: L.nav_afiliados_label, icon: Gift },
    { to: "/admin", label: L.nav_admin_label, icon: ShieldCheck, adminOnly: true },
  ];
}

function buildAdminNav(L: NavigationLabels): NavItem[] {
  return [
    { to: "/admin", label: "Visão Geral", icon: PieChart },
    { to: "/admin/modulos", label: L.nav_modulo_principal_label, icon: LayoutGrid },
    { to: "/admin/sessao-extra", label: L.nav_sessao_especial_label, icon: PlaySquare },
    { to: "/admin/aliados", label: L.nav_parceiros_label, icon: Store },
    { to: "/admin/consultoria", label: L.nav_consultoria_label, icon: MessageSquare },
    { to: "/admin/mentoria-grupo", label: L.nav_mentoria_grupo_label, icon: Users },
    { to: "/admin/mentoria-individual", label: L.nav_mentoria_individual_label, icon: User },
    { to: "/admin/eventos", label: L.nav_eventos_label, icon: Calendar },
    { to: "/admin/embaixadores", label: L.nav_afiliados_label, icon: Gift },
    { to: "/admin/conteudos", label: `${L.nav_aulas_materiais_label} (Geral)`, icon: Database },
    { to: "/admin/banners", label: "Banners", icon: Image },
    { to: "/admin/membros", label: "Membros", icon: Users },
    { to: "/admin/acessos", label: "Acessos", icon: Lock },
  ];
}


export function AppShell({
  children,
  title,
  subtitle,
  breadcrumbs,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  breadcrumbs?: { label: string; to?: string }[];
}) {
  const ctx = AuthRoute.useRouteContext() as any;
  const { settings: platformSettings, copyrightText, supportEmail, websiteUrl } = usePlatformSettings();
  const labels = useNavigationLabels();

  const navigate = useNavigate();
  const router = useRouter();
  const qc = useQueryClient();
  const pathname = useLocation().pathname;
  const [open, setOpen] = useState(false);

  const roles = ctx?.roles || [];
  const isDeveloper = roles.some((r: any) => r.role === "developer");

  const initials = (ctx.profile.full_name || ctx.profile.email)
    .split(" ")
    .map((s: string) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    router.invalidate();
    navigate({ to: "/auth", replace: true });
  }

  const items = buildNav(labels).filter((i) => !i.adminOnly || ctx.isAdmin);
  const ADMIN_NAV = buildAdminNav(labels);
  const isAdminPath = pathname.startsWith("/admin");
  const isDeveloperPath = pathname.startsWith("/_authenticated/developer");
  
  let currentNavItems = (ctx.isAdmin && isAdminPath) ? ADMIN_NAV : items;
  
  if (isDeveloper && isDeveloperPath) {
    currentNavItems = [
      { to: "/developer", label: "Configuração Master", icon: ShieldCheck },
      { to: "/admin", label: "Voltar ao Admin", icon: PieChart },
      { to: "/inicio", label: `Voltar para ${labels.nav_inicio_label}`, icon: Home },
    ];
  } else if (isDeveloper && isAdminPath) {
    currentNavItems = [
      ...ADMIN_NAV,
      { to: "/developer", label: "Configuração Master", icon: ShieldCheck },
    ];
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-20 xl:w-64 flex-col border-r border-border bg-sidebar transition-all duration-300 group/sidebar overflow-x-hidden">
        <SidebarInner items={currentNavItems} pathname={pathname} initials={initials} ctx={ctx} onSignOut={signOut} router={router} />
      </aside>

      {/* Mobile Menu Overlay / Hamburger UI */}
      <div 
        className={`lg:hidden fixed inset-0 z-50 transition-all duration-500 ease-in-out ${open ? "visible" : "invisible"}`}
      >
        {/* Backdrop overlay */}
        <div 
          className={`absolute inset-0 bg-background/95 backdrop-blur-xl transition-opacity duration-500 ease-in-out ${open ? "opacity-100" : "opacity-0"}`} 
          onClick={() => setOpen(false)} 
        />
        
        {/* Centered content menu */}
        <div className={`relative h-full flex flex-col items-center justify-center p-6 transition-all duration-500 ease-out ${open ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-4"}`}>
          <button 
            onClick={() => setOpen(false)} 
            className="absolute top-6 right-6 p-3 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Fechar menu"
          >
            <X size={28} />
          </button>

          <div className="w-full max-w-sm flex flex-col items-center gap-8">
            <Link to="/inicio" onClick={() => setOpen(false)} className="mb-4">
              <BrandingLogo size="xl" />
            </Link>

            <nav className="w-full max-h-[60vh] overflow-y-auto scrollbar-hide px-2">
              <ul className="space-y-2">
                {currentNavItems.filter(i => !i.isSubItem).map((it) => {
                  const active = pathname === it.to || (it.to !== '/' && pathname.startsWith(it.to + "/"));
                  const Icon = it.icon;
                  return (
                    <li key={it.to}>
                      <Link
                        to={it.to}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-4 px-6 py-4 rounded-xl text-lg font-bold transition-all border ${
                          active 
                            ? "bg-primary/10 text-primary border-primary/20" 
                            : "text-foreground hover:bg-surface-3 border-transparent"
                        }`}
                      >
                        <Icon size={22} className={active ? "text-primary" : "text-muted-foreground"} />
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="w-full pt-8 border-t border-border flex flex-col items-center gap-4">
               <div className="flex items-center gap-4 w-full px-6">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary/20 text-primary text-base font-bold">
                    {initials || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{ctx.profile.full_name || "Membro"}</p>
                    <p className="truncate text-xs text-muted-foreground uppercase tracking-widest font-bold">
                      {ctx.isAdmin ? "Administrador" : "Membro"}
                    </p>
                  </div>
                  <button
                    onClick={signOut}
                    className="p-3 rounded-full bg-surface-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                    aria-label="Sair"
                  >
                    <LogOut size={20} />
                  </button>
               </div>
               <Button asChild variant="outline" className="w-[calc(100%-3rem)] h-12 rounded-xl border-primary/20 text-primary font-bold">
                  <Link to="/perfil" onClick={() => setOpen(false)}>Ver Perfil</Link>
               </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 lg:pl-20 xl:pl-64 flex flex-col min-h-screen transition-all duration-300">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/85 backdrop-blur px-4 sm:px-6">
          <button
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-surface-3 transition-colors shrink-0"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu size={22} />
          </button>

          <div className="min-w-0 flex-1">
            {breadcrumbs && breadcrumbs.length > 0 && (
              <nav className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground min-w-0 overflow-hidden">
                {breadcrumbs.map((b, i) => (
                  <span key={i} className="flex items-center gap-1 min-w-0 shrink-0">
                    {b.to ? (
                      <Link to={b.to} className="hover:text-foreground truncate max-w-[80px] sm:max-w-[150px] transition-colors">{b.label}</Link>
                    ) : (
                      <span className="truncate max-w-[80px] sm:max-w-[150px]">{b.label}</span>
                    )}
                    {i < breadcrumbs.length - 1 && <span className="opacity-50 shrink-0">/</span>}
                  </span>
                ))}
              </nav>
            )}
            {title && (
              <h1 className="truncate text-sm sm:text-lg font-bold mt-0.5">{title}</h1>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex flex-col items-end mr-2 text-right">
              <span className="text-[10px] font-bold text-foreground">Olá, <span className="gold-text">{(ctx.profile.full_name || "").split(" ")[0]}</span></span>
              <span className="text-[8px] text-muted-foreground uppercase tracking-widest font-bold">Membro</span>
            </div>
            <Link
              to="/perfil"
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 p-1 hover:bg-surface-3 transition-colors group/profile"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/20 text-primary text-xs font-bold group-hover/profile:bg-primary/30 transition-colors">
                {initials || "?"}
              </span>
            </Link>
            <Link
              to="/perfil"
              className="sm:hidden grid h-9 w-9 place-items-center rounded-full bg-primary/20 text-primary text-xs font-bold"
              aria-label="Meu perfil"
            >
              {initials || "?"}
            </Link>
            
            <button
              onClick={signOut}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
              title="Sair da conta"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="w-full px-4 md:px-6 xl:px-8 py-6 sm:py-8 pb-8">
          {subtitle && !title && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
          <div className="max-w-[1600px] mx-auto w-full">
            {children}
          </div>
        </main>

        <footer className="w-full border-t border-border/40 py-6 px-4 md:px-6 xl:px-8 mt-auto">
          <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-center md:text-left">
            {copyrightText}
          </p>
          <div className="flex items-center gap-4 text-[10px] uppercase tracking-widest text-muted-foreground">
            {supportEmail && (
              <a href={`mailto:${supportEmail}`} className="hover:text-foreground transition-colors">
                Suporte
              </a>
            )}
            {websiteUrl && (
              <a href={websiteUrl} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
                Website
              </a>
            )}
          </div>
          </div>
        </footer>

      </div>
    </div>
  );
}


function SidebarInner({
  items,
  pathname,
  initials,
  ctx,
  onSignOut,
  onNavigate,
  isMobile,
  router,
}: {
  items: NavItem[];
  pathname: string;
  initials: string;
  ctx: { profile: { full_name: string; email: string }; isAdmin: boolean };
  onSignOut: () => void;
  onNavigate?: () => void;
  isMobile?: boolean;
  router: any;
}) {

  return (
    <>
      <div className="flex flex-col border-b border-border bg-sidebar/50 shrink-0">
        <div className="px-3 pt-8 pb-8 flex justify-center xl:px-5">
          <Link to="/inicio" onClick={onNavigate} className="w-full">
            <BrandingLogo variant="sidebar" />
          </Link>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin">
        <p className="px-2 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70 transition-opacity duration-300 whitespace-nowrap overflow-hidden xl:opacity-100 opacity-0 lg:group-hover/sidebar:opacity-100">
          Navegação
        </p>
        <ul className="space-y-1">
          {items.map((it) => {
            const searchStr = router.state.location.searchStr || "";
            const currentPathWithSearch = pathname + searchStr;
            const isExactActive = currentPathWithSearch === it.to;
            const active = it.to.includes('?') 
              ? currentPathWithSearch === it.to || (pathname === it.to.split('?')[0] && searchStr === '')
              : (pathname === it.to || (it.to !== '/' && pathname.startsWith(it.to + "/")));

            const Icon = it.icon;
            if (it.isSubItem) {
              const parentActive = pathname === it.parent || (it.parent !== '/' && pathname.startsWith(it.parent + "/"));
              if (!parentActive && !active) return null;
            }

            return (
              <li key={it.to} className={`relative group/nav-item ${it.isSubItem ? "ml-4" : ""}`}>
                <Link
                  to={it.to}
                  onClick={onNavigate}
                  className={`relative flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-all ${
                      active
                      ? "bg-primary/15 text-foreground border border-primary/30"
                      : "text-muted-foreground hover:bg-surface-3 hover:text-foreground border border-transparent"
                  } ${isExactActive ? "ring-1 ring-primary/40 bg-primary/20" : ""} overflow-hidden group/item`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={it.isSubItem ? 14 : 16} className="shrink-0" />
                    <span className="truncate transition-all duration-300 whitespace-nowrap xl:opacity-100 xl:translate-x-0 opacity-0 -translate-x-2 lg:group-hover/sidebar:opacity-100 lg:group-hover/sidebar:translate-x-0">
                      {it.label}
                    </span>
                  </div>

                  <div className="xl:opacity-100 opacity-0 lg:group-hover/sidebar:opacity-100 transition-opacity duration-300">
                    {/* Badge removed */}
                  </div>

                </Link>
                <div className="mx-2 mt-1 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}


