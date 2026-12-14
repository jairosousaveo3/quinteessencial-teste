import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery, type QueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Eye, Loader2, Save, Star, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uploadDirectoryPhoto } from "@/lib/image-upload";
import { useResolvedStorageUrl } from "@/lib/storage-url";
import { saveMyDirectoryProfile } from "@/lib/directory.functions";
import { AppShell } from "@/components/app-shell";
import { Route as AuthRoute } from "@/routes/_authenticated/route";
import {
  HIGHLIGHT_THRESHOLD,
  SERVICE_FORMATS,
  STATUS_LABEL,
  UF,
  formatList,
  missingForHighlight,
  profileCompleteness,
  type DirectoryCategory,
  type DirectoryProfile,
  type DirectoryStatus,
} from "@/lib/directory";

const myAdQuery = queryOptions({
  queryKey: ["directory", "mine"],
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    const [mine, cats] = await Promise.all([
      uid
        ? supabase.from("directory_profiles").select("*").eq("user_id", uid).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase.from("directory_categories").select("*").order("position", { ascending: true }),
    ]);
    if (mine.error) throw new Error(mine.error.message);
    if (cats.error) throw new Error(cats.error.message);
    return {
      profile: (mine.data as DirectoryProfile) ?? null,
      categories: (cats.data ?? []) as DirectoryCategory[],
    };
  },
});

export const Route = createFileRoute("/_authenticated/meu-anuncio")({
  ssr: false,
  loader: ({ context }) => {
    (context as { queryClient: QueryClient }).queryClient.ensureQueryData(myAdQuery);
  },
  component: MyAd,
  errorComponent: ({ error }) => (
    <div className="p-8 text-destructive" role="alert">
      {error.message}
    </div>
  ),
  notFoundComponent: () => <div className="p-8">Nada encontrado.</div>,
  head: () => ({
    meta: [
      { title: "Meu anúncio — Parceiros" },
      {
        name: "description",
        content: "Cadastre seus serviços, pitch de vendas e contatos para os demais membros da mentoria.",
      },
      { property: "og:title", content: "Meu anúncio — Parceiros" },
      { property: "og:description", content: "Divulgue seus serviços para toda a comunidade da mentoria." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type FormState = {
  full_name: string;
  profession: string;
  company: string;
  category_id: string;
  city: string;
  state: string;
  photo_url: string;
  pitch: string;
  presentation: string;
  problem_solved: string;
  audience: string;
  services: string;
  products: string;
  differentials: string;
  service_format: string;
  whatsapp: string;
  instagram: string;
  linkedin: string;
  tiktok: string;
  facebook: string;
  website: string;
  video_url: string;
};

function MyAd() {
  const ctx = AuthRoute.useRouteContext();
  const { data } = useSuspenseQuery(myAdQuery) as {
    data: { profile: DirectoryProfile | null; categories: DirectoryCategory[] };
  };
  const qc = useQueryClient();
  const existing = data.profile;
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState<FormState>(() => ({
    full_name: existing?.full_name ?? ctx.profile.full_name ?? "",
    profession: existing?.profession ?? "",
    company: existing?.company ?? "",
    category_id: existing?.category_id ?? "",
    city: existing?.city ?? "",
    state: existing?.state ?? "",
    photo_url: existing?.photo_url ?? "",
    pitch: existing?.pitch ?? "",
    presentation: existing?.presentation ?? "",
    problem_solved: existing?.problem_solved ?? "",
    audience: existing?.audience ?? "",
    services: (existing?.services ?? []).join(", "),
    products: (existing?.products ?? []).join(", "),
    differentials: existing?.differentials ?? "",
    service_format: existing?.service_format ?? "online",
    whatsapp: existing?.whatsapp ?? "",
    instagram: existing?.instagram ?? "",
    linkedin: (existing as { linkedin?: string } | null)?.linkedin ?? "",
    tiktok: (existing as { tiktok?: string } | null)?.tiktok ?? "",
    facebook: (existing as { facebook?: string } | null)?.facebook ?? "",
    website: existing?.website ?? "",
    video_url: (existing as { video_url?: string } | null)?.video_url ?? "",
  }));

  const resolvedPhotoUrl = useResolvedStorageUrl(form.photo_url);

  useEffect(() => {
    if (existing) setForm((f) => ({ ...f, full_name: f.full_name || existing.full_name }));
  }, [existing]);

  const draft = {
    ...form,
    services: formatList(form.services),
    products: formatList(form.products),
  } as unknown as Partial<DirectoryProfile>;
  const completeness = profileCompleteness(draft);
  const missing = missingForHighlight(draft);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      if (!ctx.userId) throw new Error("Sessão expirada. Faça login novamente para enviar a foto.");
      const url = await uploadDirectoryPhoto(file, ctx.userId);
      set("photo_url", url);
      toast.success("Foto enviada");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  const saveFn = useServerFn(saveMyDirectoryProfile);
  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        category_id: form.category_id || null,
        full_name: form.full_name.trim(),
        profession: form.profession.trim(),
        company: form.company.trim(),
        city: form.city.trim(),
        state: form.state.trim().toUpperCase(),
        photo_url: form.photo_url || null,
        pitch: form.pitch.trim(),
        presentation: form.presentation.trim(),
        problem_solved: form.problem_solved.trim(),
        audience: form.audience.trim(),
        services: formatList(form.services),
        products: formatList(form.products),
        differentials: form.differentials.trim(),
        service_format: form.service_format as "online" | "presencial" | "ambos",
        whatsapp: form.whatsapp.trim(),
        instagram: form.instagram.trim(),
        linkedin: form.linkedin.trim(),
        tiktok: form.tiktok.trim(),
        facebook: form.facebook.trim(),
        website: form.website.trim(),
        video_url: form.video_url.trim(),
      };
      const result = await saveFn({ data: payload });
      return result.id;
    },
    onSuccess: () => {
      toast.success("Anúncio salvo! Já está visível para a comunidade.");
      qc.invalidateQueries({ queryKey: ["directory"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppShell
      title="Meu anúncio nos Parceiros"
      subtitle="Mostre para toda a comunidade o que você faz — quanto mais claro o seu pitch, mais fácil ser indicado."
      breadcrumbs={[{ label: "Parceiros", to: "/profissionais" }, { label: "Meu anúncio" }]}
    >
      <form
        className="mx-auto max-w-3xl space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (form.full_name.trim().length < 2) {
            toast.error("Informe seu nome.");
            return;
          }
          save.mutate();
        }}
      >
        {existing && (
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span className="text-muted-foreground">
              Situação do seu anúncio:{" "}
              <strong className="text-foreground">{STATUS_LABEL[existing.status as DirectoryStatus]}</strong>
            </span>
            <Link to="/profissional/$id" params={{ id: existing.id }} className="btn-secondary h-9 px-3 text-xs">
              <Eye size={14} /> Ver como aparece
            </Link>
          </div>
        )}

        <div className="surface-card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-sm font-semibold">
              <Star size={15} className="text-primary" /> Selo Destaque
            </p>
            <span
              className={`text-sm font-bold ${completeness >= HIGHLIGHT_THRESHOLD ? "text-primary" : "text-muted-foreground"}`}
            >
              {completeness}% completo
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completeness}%` }} />
          </div>
          {completeness >= HIGHLIGHT_THRESHOLD ? (
            <p className="text-xs text-muted-foreground">
              Seu anúncio tem o selo Destaque e aparece entre os primeiros dos Parceiros. Mantenha as informações
              atualizadas para continuar em evidência.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Chegue a {HIGHLIGHT_THRESHOLD}% para ganhar o selo Destaque e subir na lista. Falta preencher:{" "}
              <strong className="text-foreground">{missing.join(", ")}</strong>.
            </p>
          )}
        </div>

        <Card title="Identificação">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Nome completo">
              <input
                className="input-field"
                value={form.full_name}
                onChange={(e) => set("full_name", e.target.value)}
              />
            </F>
            <F label="Profissão">
              <input
                className="input-field"
                placeholder="Ex: Arquiteta de Interiores"
                value={form.profession}
                onChange={(e) => set("profession", e.target.value)}
              />
            </F>
            <F label="Empresa (opcional)">
              <input className="input-field" value={form.company} onChange={(e) => set("company", e.target.value)} />
            </F>
            <F label="Área de atuação">
              <select
                className="input-field"
                value={form.category_id}
                onChange={(e) => set("category_id", e.target.value)}
              >
                <option value="">Selecione…</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </F>
            <F label="Cidade">
              <input className="input-field" value={form.city} onChange={(e) => set("city", e.target.value)} />
            </F>
            <F label="Estado">
              <select className="input-field" value={form.state} onChange={(e) => set("state", e.target.value)}>
                <option value="">UF</option>
                {UF.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </F>
          </div>

          <F label="Foto de perfil">
            <div className="flex flex-wrap items-center gap-3">
              <div className="h-20 w-20 overflow-hidden rounded-xl bg-surface-3">
                {resolvedPhotoUrl && (
                  <img
                    src={resolvedPhotoUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <label className="btn-secondary cursor-pointer">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? "Enviando..." : form.photo_url ? "Trocar foto" : "Enviar foto"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f);
                    e.target.value = "";
                  }}
                />
              </label>
              {form.photo_url && (
                <button type="button" className="btn-secondary text-destructive" onClick={() => set("photo_url", "")}>
                  Remover
                </button>
              )}
            </div>
          </F>
        </Card>

        <Card title="Seu pitch de vendas">
          <F label="Pitch curto (uma frase que vende o seu trabalho)">
            <textarea
              className="input-field h-auto py-2.5"
              rows={2}
              maxLength={300}
              placeholder="Ex: Transformo plantas em ambientes que valorizam o imóvel."
              value={form.pitch}
              onChange={(e) => set("pitch", e.target.value)}
            />
          </F>
          <F label="Vídeo de apresentação (link)">
            <input
              className="input-field"
              placeholder="YouTube, Vimeo, Google Drive, Loom..."
              value={form.video_url}
              onChange={(e) => set("video_url", e.target.value)}
            />
          </F>
          <F label="Apresentação profissional">
            <textarea
              className="input-field h-auto py-2.5"
              rows={4}
              value={form.presentation}
              onChange={(e) => set("presentation", e.target.value)}
            />
          </F>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Problema que você resolve">
              <textarea
                className="input-field h-auto py-2.5"
                rows={3}
                value={form.problem_solved}
                onChange={(e) => set("problem_solved", e.target.value)}
              />
            </F>
            <F label="Público que atende">
              <textarea
                className="input-field h-auto py-2.5"
                rows={3}
                value={form.audience}
                onChange={(e) => set("audience", e.target.value)}
              />
            </F>
          </div>
        </Card>

        <Card title="Serviços e diferenciais">
          <F label="Principais serviços (separe por vírgula)">
            <input
              className="input-field"
              placeholder="Projeto de interiores, Consultoria, Gerenciamento de obra"
              value={form.services}
              onChange={(e) => set("services", e.target.value)}
            />
          </F>
          <F label="Produtos (separe por vírgula)">
            <input className="input-field" value={form.products} onChange={(e) => set("products", e.target.value)} />
          </F>
          <F label="Diferenciais">
            <textarea
              className="input-field h-auto py-2.5"
              rows={3}
              value={form.differentials}
              onChange={(e) => set("differentials", e.target.value)}
            />
          </F>
          <F label="Formato de atendimento">
            <select
              className="input-field"
              value={form.service_format}
              onChange={(e) => set("service_format", e.target.value)}
            >
              {SERVICE_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </F>
        </Card>

        <Card title="Contatos (visíveis para os membros)">
          <div className="grid gap-4 sm:grid-cols-3">
            <F label="WhatsApp">
              <input
                className="input-field"
                placeholder="(11) 90000-0000"
                value={form.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
              />
            </F>
            <F label="Instagram">
              <input
                className="input-field"
                placeholder="@seuperfil"
                value={form.instagram}
                onChange={(e) => set("instagram", e.target.value)}
              />
            </F>
            <F label="Site">
              <input
                className="input-field"
                placeholder="seusite.com.br"
                value={form.website}
                onChange={(e) => set("website", e.target.value)}
              />
            </F>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <F label="LinkedIn">
              <input
                className="input-field"
                placeholder="linkedin.com/in/seuperfil"
                value={form.linkedin}
                onChange={(e) => set("linkedin", e.target.value)}
              />
            </F>
            <F label="TikTok">
              <input
                className="input-field"
                placeholder="@seuperfil"
                value={form.tiktok}
                onChange={(e) => set("tiktok", e.target.value)}
              />
            </F>
            <F label="Facebook">
              <input
                className="input-field"
                placeholder="facebook.com/seuperfil"
                value={form.facebook}
                onChange={(e) => set("facebook", e.target.value)}
              />
            </F>
          </div>
        </Card>

        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary" disabled={save.isPending}>
            {save.isPending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Salvar anúncio
          </button>
          <Link to="/profissionais" className="btn-secondary">
            Ver Parceiros
          </Link>
        </div>
      </form>
    </AppShell>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface-card space-y-4 p-5">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
