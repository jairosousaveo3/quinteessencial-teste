import { createFileRoute, Link, Outlet, redirect, useRouterState, useRouteContext } from "@tanstack/react-router";
import { LayoutDashboard, FolderKanban, FileVideo, Users, KeyRound, ArrowLeft, Image as ImageIcon, Store, Menu, X, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { BrandingLogo } from "@/components/branding/branding-logo";
import { useNavigationLabels } from "@/hooks/use-navigation-labels";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: ({ context }) => {
    const ctx = context as unknown as { isAdmin?: boolean };
    if (!ctx.isAdmin) throw redirect({ to: "/inicio" });
  },
  component: AdminLayout,
});

/** Itens do menu administrativo. As rotas são fixas; apenas os rótulos são white label. */
function useAdminItems() {
  const labels = useNavigationLabels();
  return [
    { to: "/admin", label: "Visão geral", icon: LayoutDashboard, exact: true },
    { to: "/admin/modulos", label: labels.nav_modulo_principal_label, icon: FolderKanban },
    { to: "/admin/sessao-extra", label: labels.nav_sessao_especial_label, icon: FolderKanban },
    { to: "/admin/aliados", label: labels.nav_parceiros_label, icon: Store },
    { to: "/admin/consultoria", label: labels.nav_consultoria_label, icon: FolderKanban },
    { to: "/admin/mentoria-grupo", label: labels.nav_mentoria_grupo_label, icon: FolderKanban },
    { to: "/admin/mentoria-individual", label: labels.nav_mentoria_individual_label, icon: FolderKanban },
    { to: "/admin/eventos", label: labels.nav_eventos_label, icon: FolderKanban },
    { to: "/admin/embaixadores", label: labels.nav_afiliados_label, icon: FolderKanban },
    { to: "/admin/conteudos", label: `${labels.nav_aulas_materiais_label} (Geral)`, icon: FileVideo },
    { to: "/admin/banners", label: "Banners", icon: ImageIcon },
    { to: "/admin/membros", label: "Membros", icon: Users },
    { to: "/admin/acessos", label: "Acessos", icon: KeyRound },
  ];
}

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const ctx = useRouteContext({ from: "/_authenticated/admin" }) as any;
  const labels = useNavigationLabels();
  const items = useAdminItems();

  const roles = ctx?.roles || [];
  const isDeveloper = roles.some((r: any) => r.role === "developer");

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-sidebar overflow-y-auto scrollbar-thin">
        <SidebarContent items={items} pathname={pathname} isDeveloper={isDeveloper} />
      </aside>

      {/* Mobile Menu Overlay / Hamburger UI */}
      <div 
        className={`md:hidden fixed inset-0 z-50 transition-all duration-500 ease-in-out ${open ? "visible" : "invisible"}`}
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
              <BrandingLogo size="xl" variant="admin" />
            </Link>

            <nav className="w-full max-h-[60vh] overflow-y-auto scrollbar-hide px-2">
              <ul className="space-y-2">
                {items.map((it) => {
                  const active = it.exact ? pathname === it.to : pathname.startsWith(it.to);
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
                
                {isDeveloper && (
                  <li className="pt-4 mt-4 border-t border-primary/20">
                    <Link
                      to="/developer"
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-4 px-6 py-4 rounded-xl text-lg font-bold transition-all border ${
                        pathname.startsWith("/_authenticated/developer")
                          ? "bg-primary/10 text-primary border-primary/20" 
                          : "text-primary/80 hover:bg-primary/5 border-transparent"
                      }`}
                    >
                      <ShieldCheck size={22} className="text-primary" />
                      Configuração Master
                    </Link>
                  </li>
                )}
              </ul>
            </nav>

            <div className="w-full pt-8 border-t border-border flex flex-col items-center gap-4">
              <Link
                to="/inicio"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors"
              >
                <ArrowLeft size={18} /> Voltar ao App
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 h-16">
            <div className="flex items-center gap-3">
              <button
                className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-surface-3 transition-colors shrink-0"
                onClick={() => setOpen(true)}
                aria-label="Abrir menu"
              >
                <Menu size={22} />
              </button>
              <div className="hidden md:flex items-center gap-1.5">
                <p className="text-sm font-bold">{labels.nav_admin_label}</p>
              </div>
              <div className="md:hidden">
                <p className="text-xs font-bold uppercase tracking-widest text-primary">Admin</p>
              </div>
            </div>

            <Link to="/inicio" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground border border-border rounded-full px-3 py-1.5 transition-all hover:bg-surface-3">
              <ArrowLeft size={14} /> Voltar ao app
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ items, pathname, isDeveloper }: { items: any[], pathname: string, isDeveloper?: boolean }) {
  return (
    <>
      <div className="flex flex-col border-b border-border bg-sidebar/50 shrink-0">
        <div className="px-3 pt-8 pb-8 flex justify-center">
          <Link to="/inicio" className="w-full">
            <BrandingLogo variant="admin" />
          </Link>
        </div>
      </div>
      <nav className="flex-1 px-4 pb-4 space-y-1">
        {items.map((it) => {
          const active = it.exact ? pathname === it.to : pathname.startsWith(it.to);
          const Icon = it.icon;
          return (
            <div key={it.to} className="group/nav-item">
              <Link
                to={it.to}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm border transition-all ${
                  active
                    ? "bg-primary/15 text-foreground border-primary/30"
                    : "text-muted-foreground hover:bg-surface-3 hover:text-foreground border-transparent"
                }`}
              >
                <Icon size={16} /> {it.label}
              </Link>
              <div className="mx-2 mt-1 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
            </div>
          );
        })}

        {isDeveloper && (
          <div className="pt-4 mt-4 border-t border-border/50 group/nav-item">
            <Link
              to="/developer"
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm border transition-all ${
                pathname.startsWith("/_authenticated/developer")
                  ? "bg-primary/15 text-primary border-primary/30"
                  : "text-primary/70 hover:bg-primary/5 hover:text-primary border-transparent"
              }`}
            >
              <ShieldCheck size={16} /> Configuração Master
            </Link>
            <div className="mx-2 mt-1 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
          </div>
        )}
      </nav>
      <div className="p-4 border-t border-border mt-auto">
        <Link
          to="/inicio"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-surface-3 hover:text-foreground border border-transparent transition-all"
        >
          <ArrowLeft size={16} /> Voltar à Área de Membros
        </Link>
      </div>
    </>

  );
}