import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { createMember } from "@/lib/admin.functions";
import { AdminFormPage, AdminField, AdminFormCard, AdminSubmitButton } from "@/components/admin/admin-form-layout";

export const Route = createFileRoute("/_authenticated/admin/membros/novo")({
  ssr: false,
  component: AdminNewMember,
  head: () => ({ meta: [{ title: "Novo Membro — Admin" }] }),
});

function AdminNewMember() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const create = useServerFn(createMember);
  
  const [v, setV] = useState({ 
    full_name: "", 
    email: "", 
    status: "active" as "active" | "blocked" 
  });

  const createMut = useMutation({
    mutationFn: (data: typeof v) => create({ data }),
    onSuccess: () => { 
      toast.success("Membro convidado com sucesso"); 
      qc.invalidateQueries({ queryKey: ["admin", "members"] });
      navigate({ to: "/admin/membros" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage 
      title="Novo membro" 
      subtitle="Crie e convide um novo usuário para a plataforma"
      backTo="/admin/membros"
    >
      <form 
        onSubmit={(e) => { e.preventDefault(); createMut.mutate(v); }}
        className="space-y-6"
      >
        <AdminFormCard>
          <AdminField label="Nome">
            <input 
              required 
              className="input-field" 
              placeholder="Ex: João Silva"
              value={v.full_name} 
              onChange={(e) => setV({ ...v, full_name: e.target.value })} 
            />
          </AdminField>

          <AdminField label="E-mail">
            <input 
              required 
              type="email" 
              className="input-field" 
              placeholder="email@exemplo.com"
              value={v.email} 
              onChange={(e) => setV({ ...v, email: e.target.value })} 
            />
          </AdminField>

          <AdminField label="Status">
            <select 
              className="input-field" 
              value={v.status} 
              onChange={(e) => setV({ ...v, status: e.target.value as "active" | "blocked" })}
            >
              <option value="active">Ativo</option>
              <option value="blocked">Bloqueado</option>
            </select>
          </AdminField>

          <p className="text-sm text-muted-foreground italic bg-surface-2 p-3 rounded-lg border border-border/50">
            Um convite será enviado por e-mail para que o membro defina sua própria senha.
          </p>

          <AdminSubmitButton 
            submitting={createMut.isPending} 
            label="Convidar Membro" 
          />
        </AdminFormCard>
      </form>
    </AdminFormPage>
  );
}
