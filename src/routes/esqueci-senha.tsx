import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/esqueci-senha")({
  ssr: false,
  component: ForgotPassword,
  head: () => ({ meta: [{ title: "Recuperar senha" }] }),
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      setSent(true);
      toast.success("Enviamos as instruções por e-mail.");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-background">
      <div className="w-full max-w-md surface-card p-8">
        <h1 className="text-xl font-semibold">Recuperar senha</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Digite o e-mail cadastrado e enviaremos as instruções para redefinir sua senha.
        </p>
        {sent ? (
          <div className="mt-6 rounded-lg border border-accent/30 bg-accent/10 p-4 text-sm">
            Se este e-mail estiver cadastrado, você receberá as instruções em instantes.
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn-primary w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" size={16} />} Enviar instruções
            </button>
          </form>
        )}
        <div className="mt-6 text-center">
          <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">
            Voltar para entrar
          </Link>
        </div>
      </div>
    </div>
  );
}