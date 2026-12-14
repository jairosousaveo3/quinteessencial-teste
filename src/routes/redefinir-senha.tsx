import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/redefinir-senha")({
  ssr: false,
  component: ResetPassword,
  head: () => ({ meta: [{ title: "Redefinir senha" }] }),
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      setHasSession(!!session);
      setIsValidating(false);
    }
    checkSession();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!hasSession) {
      toast.error("Sessão inválida ou expirada.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Senha atualizada");
      navigate({ to: "/auth", replace: true });
    }
  }

  if (isValidating) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-background">
        <div className="w-full max-w-md surface-card p-8 space-y-6 text-center">
          <h1 className="text-xl font-semibold">Link inválido</h1>
          <p className="text-muted-foreground">
            Este link de definição de senha é inválido ou expirou.
          </p>
          <Link to="/auth" className="btn-primary w-full block">
            Voltar para o login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-background">
      <form className="w-full max-w-md surface-card p-8 space-y-4" onSubmit={submit}>
        <h1 className="text-xl font-semibold">Definir nova senha</h1>
        <div className="space-y-2">
          <input
            type="password"
            required
            minLength={6}
            placeholder="Nova senha"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <input
            type="password"
            required
            minLength={6}
            placeholder="Confirmar nova senha"
            className="input-field"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        <button className="btn-primary w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" size={16} />} Salvar nova senha
        </button>
      </form>
    </div>
  );
}
