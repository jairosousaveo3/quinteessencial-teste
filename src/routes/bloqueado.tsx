import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/bloqueado")({
  ssr: false,
  component: BlockedPage,
  head: () => ({
    title: "Acesso bloqueado",
    meta: [
      {
        name: "description",
        content: "Seu acesso está temporariamente suspenso. Entre em contato com o suporte.",
      },
    ],
  }),
});

function BlockedPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="flex justify-center">
          <div className="rounded-2xl bg-destructive/10 p-4 ring-1 ring-destructive/20 shadow-xl shadow-destructive/5">
            <ShieldAlert size={48} className="text-destructive" />
          </div>
        </div>
        
        <div className="space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
            Acesso Negado
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Seu perfil de membro está marcado como <span className="text-destructive font-semibold">bloqueado</span>.
          </p>
        </div>

        <div className="surface-card bg-surface-2/40 p-6 border border-destructive/20">
          <p className="text-sm text-muted-foreground">
            Iso pode acontecer devido a pendências na assinatura ou violação dos termos da mentoria.
            Para recuperar seu acesso, entre em contato com o suporte administrativo.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/auth"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-surface-3 px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-surface-4 active:scale-95"
          >
            <ArrowLeft size={16} />
            Voltar ao login
          </Link>
          <a
            href="mailto:suporte@sociedadedopoder.com.br"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:opacity-90 active:scale-95"
          >
            Falar com suporte
          </a>
        </div>
      </div>

      <footer className="mt-16 text-xs text-muted-foreground/60 uppercase tracking-widest font-semibold">
        Acesso restrito
      </footer>
    </div>
  );
}
