import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertBanner } from "@/lib/admin.functions";
import { AdminFormPage, AdminFormCard, AdminField, AdminSubmitButton, AdminUploadField } from "@/components/admin/admin-form-layout";
import type { BannerRow } from "../modulos/route";

export const Route = createFileRoute("/_authenticated/admin/banners/novo")({
  ssr: false,
  component: NewBannerPage,
  head: () => ({ meta: [{ title: "Novo Banner — Admin" }] }),
});

function NewBannerPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertBanner);

  const [form, setForm] = useState<Partial<BannerRow>>({
    title: "",
    image_url: "",
    link_url: "",
    active: true,
    position: 0,
    placement: "home",
  });

  const save = useMutation({
    mutationFn: (v: Partial<BannerRow>) => {
      if (!v.image_url) throw new Error("Envie uma imagem para o banner.");
      return upsert({
        data: {
          title: v.title ?? "",
          image_url: v.image_url ?? "",
          link_url: v.link_url ?? "",
          active: v.active ?? true,
          position: v.position ?? 0,
          placement: (v.placement as "home" | "module") ?? "home",
        },
      });
    },
    onSuccess: () => {
      toast.success("Banner criado com sucesso");
      qc.invalidateQueries({ queryKey: ["admin", "banners"] });
      qc.invalidateQueries({ queryKey: ["member", "banners"] });
      router.navigate({ to: "/admin/banners" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminFormPage
      title="Novo Banner"
      subtitle="Cadastre um novo banner para o topo da plataforma."
      backTo="/admin/banners"
    >
      <AdminFormCard>
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          <AdminField label="Título (interno, opcional)">
            <input
              className="input-field h-12 bg-surface-2 px-4"
              value={form.title ?? ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex: Promoção de junho"
            />
          </AdminField>

          <AdminField label="Imagem do banner (recomendado 1600×500)">
            <AdminUploadField
              value={form.image_url ?? ""}
              onChange={(url) => setForm({ ...form, image_url: url })}
            />
          </AdminField>

          <AdminField label="Link ao clicar (opcional)">
            <input
              className="input-field h-12 bg-surface-2 px-4"
              placeholder="https://..."
              value={form.link_url ?? ""}
              onChange={(e) => setForm({ ...form, link_url: e.target.value })}
            />
          </AdminField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <AdminField label="Status">
              <select
                className="input-field h-12 bg-surface-2 px-4"
                value={form.active ? "1" : "0"}
                onChange={(e) => setForm({ ...form, active: e.target.value === "1" })}
              >
                <option value="1">Ativo</option>
                <option value="0">Inativo</option>
              </select>
            </AdminField>
            <AdminField label="Posição">
              <input
                type="number"
                min={0}
                className="input-field h-12 bg-surface-2 px-4"
                value={form.position ?? 0}
                onChange={(e) => setForm({ ...form, position: Number(e.target.value) })}
              />
            </AdminField>
          </div>

          <AdminField label="Onde exibir">
            <select
              className="input-field h-12 bg-surface-2 px-4"
              value={(form.placement as string) ?? "home"}
              onChange={(e) => setForm({ ...form, placement: e.target.value as "home" | "module" })}
            >
              <option value="home">Início (Home) — em carrossel</option>
              <option value="module">Topo da página da Área Principal</option>
            </select>
          </AdminField>

          <AdminSubmitButton
            submitting={save.isPending}
            label="Criar banner"
          />
        </form>
      </AdminFormCard>
    </AdminFormPage>
  );
}
