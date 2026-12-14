import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getAmbassadorSettings } from "@/lib/ambassadors-config.functions";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { useNavigationLabels } from "@/hooks/use-navigation-labels";
import { Button } from "@/components/ui/button";
import { ExternalLink, AlertTriangle, Image as ImageIcon } from "lucide-react";
import { toDisplayImageUrl } from "@/lib/drive";
import { useEffect, useState } from "react";
import { resolveStorageUrl } from "@/lib/storage-url";

export const Route = createFileRoute("/_authenticated/embaixadores")({
  ssr: false,
  component: AmbassadorMainPage,
  head: () => ({ meta: [{ title: "Afiliados" }] }),
});

function AmbassadorMainPage() {
  const navLabels = useNavigationLabels();
  const fetchSettings = useServerFn(getAmbassadorSettings);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  const { data: settings, isLoading } = useQuery({
    queryKey: ["ambassador-settings"],
    queryFn: () => fetchSettings(),
  });

  useEffect(() => {
    if (settings?.cover_image_url) {
      resolveStorageUrl(settings.cover_image_url).then(setCoverUrl);
    }
  }, [settings?.cover_image_url]);

  if (isLoading) {
    return (
      <AppShell>
        <div className="animate-pulse space-y-6">
          <div className="h-64 bg-surface-2 rounded-3xl" />
          <div className="h-10 w-48 bg-surface-2 rounded-lg" />
          <div className="h-20 bg-surface-2 rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (!settings || settings.status === "inactive") {
    return (
      <AppShell title={navLabels.nav_afiliados_label}>
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 px-6">
          <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20">
            <AlertTriangle size={40} />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tighter">Inscrições Indisponíveis</h2>
          <p className="text-muted-foreground max-w-md italic">
            O programa de embaixadores não está aceitando novas inscrições no momento. 
            Tente novamente mais tarde ou entre em contato com o suporte.
          </p>
        </div>
      </AppShell>
    );
  }

  const finalCover = coverUrl || toDisplayImageUrl(settings.cover_image_url) || "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&q=80&w=1600";

  return (
    <AppShell breadcrumbs={[{ label: navLabels.nav_afiliados_label }]}>
      <div className="max-w-5xl mx-auto space-y-12 pb-12">
        {/* Hero Section */}
        <div className="relative group overflow-hidden rounded-[2.5rem] border border-border/40 bg-surface-1 shadow-2xl">
          <div className="aspect-[21/9] md:aspect-[21/7] relative overflow-hidden">
            <img 
              src={finalCover} 
              alt="Capa Embaixadores" 
              className="w-full h-full object-cover grayscale-[0.3] group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
            
            <div className="absolute inset-0 p-8 md:p-12 flex flex-col justify-end">
              <div className="space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2 bg-primary/20 backdrop-blur-md px-3 py-1 rounded-full border border-primary/30">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Oportunidade Exclusiva</span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none">
                  {settings.title}
                </h1>
                <p className="text-xl md:text-2xl font-bold text-primary italic leading-tight">
                  {settings.subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-8">
            <div className="prose prose-invert max-w-none">
              <p className="text-lg text-muted-foreground leading-relaxed whitespace-pre-wrap italic">
                {settings.description || "Transforme sua influência e suas conexões em oportunidades únicas de crescimento e networking na plataforma."}
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl bg-surface-1 border border-border/40 hover:border-primary/20 transition-all group">
                <h3 className="font-bold text-primary uppercase tracking-widest text-xs mb-2">Comissionamento</h3>
                <p className="text-muted-foreground text-sm">Receba recompensas diretas por cada novo membro indicado através da plataforma Eduzz.</p>
              </div>
              <div className="p-6 rounded-2xl bg-surface-1 border border-border/40 hover:border-primary/20 transition-all group">
                <h3 className="font-bold text-primary uppercase tracking-widest text-xs mb-2">Suporte & Materiais</h3>
                <p className="text-muted-foreground text-sm">Acesso a criativos e estratégias validadas para potencializar seus resultados.</p>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-24 space-y-6">
            <div className="p-8 rounded-3xl bg-surface-2 border border-primary/20 shadow-xl shadow-primary/5 space-y-6 text-center">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em]">Comece agora</p>
                <h2 className="text-2xl font-black uppercase tracking-tighter">Pronto para o próximo nível?</h2>
              </div>
              
              {settings.external_url ? (
                <Button 
                  asChild
                  className="w-full h-16 rounded-2xl bg-primary text-background hover:opacity-90 font-black uppercase tracking-widest text-sm shadow-lg shadow-primary/20 transition-all hover:-translate-y-1"
                >
                  <a href={settings.external_url} target="_blank" rel="noopener noreferrer">
                    {settings.button_label}
                    <ExternalLink className="ml-2" size={18} />
                  </a>
                </Button>
              ) : (
                <div className="p-4 rounded-xl bg-surface-3 text-muted-foreground text-xs italic border border-border/40">
                  Link de inscrição em breve.
                </div>
              )}
              
              <p className="text-[10px] text-muted-foreground uppercase font-medium tracking-wider">
                Inscrição segura via plataforma Eduzz
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
