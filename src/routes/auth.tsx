import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandingLogo } from "@/components/branding/branding-logo";
import { usePlatformSettings } from "@/hooks/use-platform-settings";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthPage,
  head: () => ({ meta: [{ title: "Entrar" }] }),
});

function AuthPage() {
  const navigate = useNavigate();
  const { loginTitle, loginSubtitle } = usePlatformSettings();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/inicio", replace: true });
    });
  }, [navigate]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: prof, error: profileError } = await supabase
        .from("profiles")
        .select("status")
        .eq("id", data.user!.id)
        .maybeSingle();
      if (profileError) throw new Error(`Não foi possível validar seu acesso: ${profileError.message}`);
      if (!prof) throw new Error("Seu perfil de acesso não foi encontrado. Tente novamente em instantes.");
      if (prof?.status === "blocked") {
        await supabase.auth.signOut();
        navigate({ to: "/bloqueado", replace: true });
        return;
      }
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;

      toast.success("Login realizado");
      
      navigate({ to: "/inicio", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao entrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 sm:py-12" style={{ background: "linear-gradient(180deg, var(--color-background), var(--color-surface-2))" }}>
      <div className="w-full max-w-md space-y-8">
        <div className="mb-8 flex flex-col items-center">
          <BrandingLogo size="xl" variant="auth" />
          <p className="mt-2 text-sm text-muted-foreground">{loginSubtitle}</p>
        </div>

        <div className="surface-card p-5 sm:p-8 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-4">
            <h2 className="text-xl font-semibold">{loginTitle}</h2>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">E-mail</label>
              <input
                type="email"
                required
                autoComplete="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Senha</label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className="input-field pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPwd ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full w-full-mobile">
                {loading && <Loader2 className="animate-spin" size={16} />}
                Entrar
              </button>

              <div className="text-center text-sm">
                <Link to="/esqueci-senha" className="text-muted-foreground hover:text-foreground">
                  Esqueci minha senha
                </Link>
              </div>

            </form>
        </div>
      </div>
    </div>
  );
}