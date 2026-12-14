import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, ShieldCheck, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/alterar-senha")({
  ssr: false,
  component: ChangePasswordPage,
  head: () => ({ meta: [{ title: "Alterar Senha" }] }),
});

function ChangePasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        navigate({ to: "/auth", replace: true });
      } else {
        setUser(data.user);
      }
    });
  }, [navigate]);

  const requirements = [
    { label: "No mínimo 6 caracteres", test: (p: string) => p.length >= 6 },
    { label: "Pelo menos uma letra maiúscula", test: (p: string) => /[A-Z]/.test(p) },
    { label: "Pelo menos um caractere especial (!@#$%^&*)", test: (p: string) => /[!@#$%^&*(),.?":{}|<>]/.test(p) },
    { label: "As senhas devem coincidir", test: (p: string) => p === confirmPassword && p !== "" },
  ];

  const isValid = requirements.every((r) => r.test(password));

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) {
      toast.error("A senha não atende aos requisitos.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      // Password updated successfully via invite or regular update flow.

      toast.success("Senha atualizada com sucesso!");
      navigate({ to: "/inicio", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao atualizar senha");
    } finally {
      setLoading(false);
    }
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12" style={{ background: "linear-gradient(180deg, var(--color-background), var(--color-surface-2))" }}>
      <div className="w-full max-w-md">
        <div className="mb-8 text-center text-balance">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck size={32} />
          </div>
          <h1 className="text-3xl font-extrabold text-foreground">
            Defina sua Senha
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Como este é seu primeiro acesso, você precisa cadastrar uma nova senha segura.
          </p>
        </div>

        <div className="surface-card p-6 sm:p-8 shadow-2xl border border-border/50">
          <form onSubmit={handleUpdatePassword} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-muted-foreground">Nova Senha</label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    required
                    className="input-field pr-10"
                    placeholder="Sua nova senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-muted-foreground">Confirmar Senha</label>
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  className="input-field"
                  placeholder="Repita a senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-xl bg-surface-2 p-4 space-y-3 border border-border/30">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Requisitos da senha:
              </p>
              <ul className="space-y-2">
                {requirements.map((req, idx) => {
                  const met = req.test(password);
                  return (
                    <li key={idx} className="flex items-center gap-2 text-sm">
                      {met ? (
                        <CheckCircle2 size={16} className="text-emerald-500" />
                      ) : (
                        <XCircle size={16} className="text-muted-foreground/30" />
                      )}
                      <span className={met ? "text-foreground" : "text-muted-foreground"}>
                        {req.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <button 
              type="submit" 
              disabled={loading || !isValid} 
              className="btn-primary w-full py-3 text-base font-bold shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 className="animate-spin" size={18} />}
              Salvar Nova Senha
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
