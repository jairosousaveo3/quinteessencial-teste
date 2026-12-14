import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { getMember, updateMember } from "@/lib/admin.functions";
import { AdminFormPage, AdminField, AdminFormCard, AdminSubmitButton } from "@/components/admin/admin-form-layout";

export const Route = createFileRoute("/_authenticated/admin/membros/$id/editar")({
  ssr: false,
  component: AdminEditMember,
  head: () => ({ meta: [{ title: "Editar Membro — Admin" }] }),
});

function AdminEditMember() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchMember = useServerFn(getMember);
  const update = useServerFn(updateMember);

  const { data: member, isLoading } = useQuery({
    queryKey: ["admin", "member", id],
    queryFn: () => fetchMember({ data: { id } }),
  });

  const [form, setForm] = useState({ full_name: "", status: "active" as "active" | "blocked" });

  useEffect(() => {
    if (member) {
      setForm({
        full_name: member.full_name ?? "",
        status: member.status as "active" | "blocked",
      });
    }
  }, [member]);

  const save = useMutation({
    mutationFn: () => update({ data: { id, full_name: form.full_name, status: form.status } }),
    onSuccess: () => {
      toast.success("Membro atualizado");
      qc.invalidateQueries({ queryKey: ["admin", "members"] });
      qc.invalidateQueries({ queryKey: ["admin", "member", id] });
      navigate({ to: "/admin/membros" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return <div className="grid place-items-center p-20"><Loader2 className="animate-spin text-primary" size={32} /></div>;
  }

  if (!member) {
    return <div className="p-20 text-center">Membro não encontrado.</div>;
  }

  return (
    <AdminFormPage
      title="Editar membro"
      subtitle={member.email}
      backTo="/admin/membros"
    >
      <form
        onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
        className="space-y-6"
      >
        <AdminFormCard>
          <AdminField label="Nome">
            <input
              required
              className="input-field"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </AdminField>

          <AdminField label="E-mail">
            <input className="input-field opacity-70" value={member.email} disabled readOnly />
          </AdminField>

          <AdminField label="Status">
            <select
              className="input-field"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "blocked" })}
            >
              <option value="active">Ativo</option>
              <option value="blocked">Bloqueado</option>
            </select>
          </AdminField>

          <AdminSubmitButton submitting={save.isPending} label="Salvar alterações" />
        </AdminFormCard>
      </form>
    </AdminFormPage>
  );
}
