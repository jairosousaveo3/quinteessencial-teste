import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Route as AuthRoute } from "./route";
import { User, Mail, ShieldCheck, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/perfil")({
  ssr: false,
  component: Profile,
  head: () => ({ meta: [{ title: "Perfil" }] }),
});

function Profile() {
  const ctx = AuthRoute.useRouteContext();
  const initials = (ctx.profile.full_name || ctx.profile.email)
    .split(" ")
    .map((s: string) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <AppShell breadcrumbs={[{ label: "Início", to: "/inicio" }, { label: "Meu perfil" }]}>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="surface-card p-6 sm:p-8 flex items-center gap-5">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-[var(--color-gold-2)] text-2xl font-black text-[var(--color-background)]">
            {initials || "?"}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold truncate">{ctx.profile.full_name || "Membro"}</h1>
            <p className="text-sm text-muted-foreground truncate">{ctx.profile.email}</p>
          </div>
        </div>

        <div className="surface-card divide-y divide-border">
          <Field icon={<User size={16} />} label="Nome completo" value={ctx.profile.full_name || "—"} />
          <Field icon={<Mail size={16} />} label="E-mail" value={ctx.profile.email} />
          <Field
            icon={<CheckCircle2 size={16} />}
            label="Status da conta"
            value={ctx.profile.status === "active" ? "Ativo" : "Bloqueado"}
          />
          <Field
            icon={<ShieldCheck size={16} />}
            label="Nível de acesso"
            value={ctx.isAdmin ? "Administrador" : "Membro"}
          />
        </div>
      </div>
    </AppShell>
  );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 px-6 py-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-3 text-primary">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-0.5 truncate font-medium">{value}</p>
      </div>
    </div>
  );
}