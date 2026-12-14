import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { bootstrapAdmin } from "@/lib/admin.functions";
import { BrandingLogo } from "@/components/branding/branding-logo";

export const Route = createFileRoute("/setup-admin")({
  ssr: false,
  component: SetupAdminPage,
  head: () => ({ meta: [{ title: "Provisionamento" }] }),
});

function SetupAdminPage() {
  const navigate = useNavigate();
  const bootstrap = useServerFn(bootstrapAdmin);

  const [full_name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");

  const bootstrapMutation = useMutation({
    mutationFn: async (input: any) => bootstrap({ data: input }),
    onSuccess: () => {
      toast.success("Administrador criado com sucesso. Faça login.");
      navigate({ to: "/auth", replace: true });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    bootstrapMutation.mutate({ full_name, email, password, bootstrap_token: token });
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 sm:py-12" style={{ background: "linear-gradient(180deg, var(--color-background), var(--color-surface-2))" }}>
      <div className="w-full max-w-md space-y-8">
        <div className="mb-8 flex flex-col items-center">
          <BrandingLogo size="xl" variant="auth" />
          <p className="mt-2 text-sm text-muted-foreground">Provisionamento Administrativo</p>
        </div>

        <div className="surface-card p-5 sm:p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Bootstrap Token (Segredo)</label>
              <input
                type="password"
                required
                className="input-field"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Nome completo</label>
              <input
                required
                className="input-field"
                value={full_name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">E-mail</label>
              <input
                type="email"
                required
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={bootstrapMutation.isPending}
              className="btn-primary w-full"
            >
              {bootstrapMutation.isPending && <Loader2 className="animate-spin" size={16} />}
              Criar administrador
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
