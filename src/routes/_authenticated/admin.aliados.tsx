import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery, type QueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  Ban,
  Check,
  Instagram,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Star,
  StarOff,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { uploadDirectoryPhoto } from "@/lib/image-upload";
import { useResolvedStorageUrl } from "@/lib/storage-url";
import {
  EMPTY_DIRECTORY_JOIN_CONFIG,
  listDirectoryJoinSubmissions,
  loadDirectoryJoinConfig,
  saveDirectoryJoinConfig,
  type DirectoryJoinConfig,
  type DirectoryJoinSubmission,
} from "@/lib/directory-join-config";

import {
  adminListDirectory,
  adminUpsertDirectoryProfile,
  adminSetDirectoryStatus,
  adminSetDirectoryFeatured,
  adminDeleteDirectoryProfile,
  adminUpsertDirectoryCategory,
  adminDeleteDirectoryCategory,
} from "@/lib/directory.functions";

import { Field } from "@/routes/_authenticated/admin/modulos/route";

import { STATUS_LABEL, type DirectoryCategory, type DirectoryProfile, type DirectoryStatus } from "@/lib/directory";

/* ============================================================
   CATEGORIAS
============================================================ */

const catQuery = queryOptions({
  queryKey: ["admin", "directory-categories"],

  queryFn: async () => {
    const { data, error } = await supabase.from("directory_categories").select("*").order("position");

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as DirectoryCategory[];
  },
});

/* ============================================================
   ROTA
============================================================ */

export const Route = createFileRoute("/_authenticated/admin/aliados")({
  ssr: false,

  loader: ({ context }) => {
    (
      context as {
        queryClient: QueryClient;
      }
    ).queryClient.ensureQueryData(catQuery);
  },

  component: AdminDirectory,

  errorComponent: ({ error }) => (
    <div className="p-8 text-destructive" role="alert">
      {error.message}
    </div>
  ),

  notFoundComponent: () => <div className="p-8">Nada encontrado.</div>,

  head: () => ({
    meta: [
      {
        title: "Parceiros — Admin",
      },
    ],
  }),
});

/* ============================================================
   FOTO
============================================================ */

function DirectoryPhoto({
  value,
  className = "h-full w-full object-cover",
}: {
  value?: string | null;
  className?: string;
}) {
  const resolvedPhotoUrl = useResolvedStorageUrl(value);

  if (!resolvedPhotoUrl) {
    return null;
  }

  return <img src={resolvedPhotoUrl} alt="" referrerPolicy="no-referrer" className={className} />;
}

/* ============================================================
   PÁGINA PRINCIPAL
============================================================ */

function AdminDirectory() {
  const listFn = useServerFn(adminListDirectory);

  const profilesQuery = queryOptions({
    queryKey: ["admin", "directory-profiles"],

    queryFn: async () => (await listFn()) as DirectoryProfile[],
  });

  const { data: profiles } = useSuspenseQuery(profilesQuery);

  const { data: categories } = useSuspenseQuery(catQuery);

  const qc = useQueryClient();

  const upsert = useServerFn(adminUpsertDirectoryProfile);

  const setStatus = useServerFn(adminSetDirectoryStatus);

  const setFeatured = useServerFn(adminSetDirectoryFeatured);

  const del = useServerFn(adminDeleteDirectoryProfile);

  const [tab, setTab] = useState<"profiles" | "categories" | "divulgacao">("profiles");

  const [term, setTerm] = useState("");

  const [filter, setFilter] = useState<"all" | DirectoryStatus>("all");

  const [editing, setEditing] = useState<Partial<DirectoryProfile> | null>(null);

  /* ============================================================
     ATUALIZAÇÃO DAS CONSULTAS
  ============================================================ */

  const refresh = () => {
    qc.invalidateQueries({
      queryKey: ["admin", "directory-profiles"],
    });

    qc.invalidateQueries({
      queryKey: ["directory"],
    });
  };

  const catName = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories]);

  /* ============================================================
     SALVAR PERFIL
  ============================================================ */

  const save = useMutation({
    mutationFn: (v: Partial<DirectoryProfile>) =>
      upsert({
        data: {
          id: v.id,

          category_id: v.category_id || null,

          full_name: v.full_name ?? "",

          profession: v.profession ?? "",

          photo_url: v.photo_url || null,

          presentation: v.presentation ?? "",

          // Campos antigos são preservados no banco, mas não são mais editados
          // separadamente no novo fluxo de 3 blocos.
          services: v.services ?? [],

          whatsapp: v.whatsapp ?? "",

          instagram: v.instagram ?? "",

          company: v.company ?? "",

          city: v.city ?? "",

          state: (v.state ?? "").toUpperCase(),

          pitch: v.pitch ?? "",

          problem_solved: v.problem_solved ?? "",

          audience: v.audience ?? "",

          products: v.products ?? [],

          differentials: v.differentials ?? "",

          service_format: (v.service_format as "online" | "presencial" | "ambos") ?? "online",

          linkedin: (v as { linkedin?: string }).linkedin ?? "",

          tiktok: (v as { tiktok?: string }).tiktok ?? "",

          facebook: (v as { facebook?: string }).facebook ?? "",

          website: v.website ?? "",

          video_url: (v as { video_url?: string }).video_url ?? "",

          status: (v.status as DirectoryStatus) ?? "approved",

          featured: v.featured ?? false,

          position: v.position ?? 0,
        },
      }),

    onSuccess: () => {
      toast.success("Perfil salvo");

      setEditing(null);

      refresh();
    },

    onError: (e: Error) => toast.error(e.message),
  });

  /* ============================================================
     STATUS
  ============================================================ */

  const mStatus = useMutation({
    mutationFn: (v: { id: string; status: DirectoryStatus }) =>
      setStatus({
        data: v,
      }),

    onSuccess: () => refresh(),

    onError: (e: Error) => toast.error(e.message),
  });

  /* ============================================================
     DESTAQUE
  ============================================================ */

  const mFeatured = useMutation({
    mutationFn: (v: { id: string; featured: boolean }) =>
      setFeatured({
        data: v,
      }),

    onSuccess: () => refresh(),

    onError: (e: Error) => toast.error(e.message),
  });

  /* ============================================================
     EXCLUIR
  ============================================================ */

  const mDelete = useMutation({
    mutationFn: (id: string) =>
      del({
        data: {
          id,
        },
      }),

    onSuccess: () => {
      toast.success("Perfil excluído");

      refresh();
    },

    onError: (e: Error) => toast.error(e.message),
  });

  /* ============================================================
     FILTRO
  ============================================================ */

  const list = useMemo(() => {
    const t = term.trim().toLowerCase();

    return profiles.filter((p) => {
      if (filter !== "all" && p.status !== filter) {
        return false;
      }

      if (!t) {
        return true;
      }

      return [p.full_name, p.profession, p.category_id ? catName[p.category_id] : ""]
        .join(" ")
        .toLowerCase()
        .includes(t);
    });
  }, [profiles, term, filter, catName]);

  /* ============================================================
     ESTATÍSTICAS
  ============================================================ */

  const stats = {
    total: profiles.length,

    pending: profiles.filter((p) => p.status === "pending").length,

    approved: profiles.filter((p) => p.status === "approved").length,

    featured: profiles.filter((p) => p.featured).length,
  };

  /* ============================================================
     MODO EDIÇÃO
  ============================================================ */

  if (editing) {
    return (
      <div className="space-y-6">
        {/* CABEÇALHO */}

        <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Parceiros</p>

            <h1 className="mt-1 text-2xl font-bold text-foreground">{editing.id ? "Editar perfil" : "Novo perfil"}</h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Preencha as informações que serão exibidas no perfil do Aliado.
            </p>
          </div>

          <button type="button" className="btn-secondary h-10 px-4" onClick={() => setEditing(null)}>
            <ArrowLeft size={15} />
            Voltar para lista
          </button>
        </div>

        {/* FORMULÁRIO */}

        <div className="max-w-5xl">
          <ProfileForm
            value={editing}
            categories={categories}
            submitting={save.isPending}
            onSubmit={(v) => save.mutate(v)}
          />
        </div>
      </div>
    );
  }

  /* ============================================================
     LISTAGEM NORMAL
  ============================================================ */

  return (
    <div className="space-y-6">
      {/* ===================================================== */}
      {/* CABEÇALHO */}
      {/* ===================================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Gestão da comunidade</p>

          <h1 className="text-2xl font-bold">Parceiros</h1>

          <p className="text-sm text-muted-foreground">Cadastre e gerencie os perfis dos Parceiros.</p>
        </div>

        <button
          className="btn-primary"
          onClick={() =>
            setEditing({
              status: "approved",
              featured: false,
              position: 0,
              service_format: "online",
            })
          }
        >
          <Plus size={16} />
          Novo perfil
        </button>
      </div>

      {/* ===================================================== */}
      {/* ESTATÍSTICAS */}
      {/* ===================================================== */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Perfis" value={stats.total} />

        <Stat label="Pendentes" value={stats.pending} highlight />

        <Stat label="Aprovados" value={stats.approved} />

        <Stat label="Destaques" value={stats.featured} />
      </div>

      {/* ===================================================== */}
      {/* ABAS */}
      {/* ===================================================== */}

      <div className="flex gap-2">
        <Tab active={tab === "profiles"} onClick={() => setTab("profiles")}>
          Perfis
        </Tab>

        <Tab active={tab === "categories"} onClick={() => setTab("categories")}>
          Categorias
        </Tab>

        <Tab active={tab === "divulgacao"} onClick={() => setTab("divulgacao")}>
          Divulgação
        </Tab>
      </div>

      {/* ===================================================== */}
      {/* PERFIS */}
      {/* ===================================================== */}

      {tab === "profiles" ? (
        <>
          {/* BUSCA */}

          <div className="flex flex-col gap-3">
            <input
              className="input-field w-full xl:max-w-sm"
              placeholder="Buscar por nome, profissão ou categoria"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />

            <div className="flex flex-wrap items-center gap-2">
              {(["all", "pending", "approved", "blocked"] as const).map((f) => (
                <Tab key={f} active={filter === f} onClick={() => setFilter(f)}>
                  {f === "all" ? "Todos" : STATUS_LABEL[f]}
                </Tab>
              ))}
            </div>
          </div>

          {/* LISTAGEM */}

          <div className="grid gap-3">
            {list.map((p) => (
              <div key={p.id} className="surface-card p-4">
                <div className="flex flex-col gap-5 xl:grid xl:grid-cols-[1fr_260px] xl:items-center xl:gap-8">
                  {/* PERFIL */}

                  <div className="flex min-w-0 items-center gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-3">
                      {p.photo_url ? (
                        <DirectoryPhoto value={p.photo_url} />
                      ) : (
                        <div className="grid h-full w-full place-items-center">
                          <UserRound size={22} className="text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">{p.full_name}</span>

                        <StatusBadge status={p.status} />

                        {p.featured && (
                          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] text-primary">
                            Destaque
                          </span>
                        )}
                      </div>

                      {p.profession && <p className="mt-1 text-sm text-muted-foreground">{p.profession}</p>}

                      {p.category_id && catName[p.category_id] && (
                        <p className="mt-1 text-xs text-primary">{catName[p.category_id]}</p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-3">
                        {p.whatsapp && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MessageCircle size={13} />
                            WhatsApp
                          </span>
                        )}

                        {p.instagram && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Instagram size={13} />
                            Instagram
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* AÇÕES */}

                  <div className="grid grid-cols-2 gap-2 xl:flex xl:flex-col">
                    {p.status !== "approved" && (
                      <button
                        className="btn-secondary col-span-2 h-9 px-3 text-xs xl:col-auto"
                        onClick={() =>
                          mStatus.mutate({
                            id: p.id,
                            status: "approved",
                          })
                        }
                      >
                        <Check size={14} />
                        Aprovar
                      </button>
                    )}

                    <button className="btn-secondary h-9 px-3 text-xs" onClick={() => setEditing(p)}>
                      <Pencil size={14} />
                      Editar
                    </button>

                    <button
                      className="btn-secondary h-9 px-3 text-xs"
                      onClick={() =>
                        mFeatured.mutate({
                          id: p.id,
                          featured: !p.featured,
                        })
                      }
                    >
                      {p.featured ? <StarOff size={14} /> : <Star size={14} />}

                      {p.featured ? "Remover destaque" : "Destacar"}
                    </button>

                    <button
                      className="btn-secondary h-9 px-3 text-xs"
                      onClick={() =>
                        mStatus.mutate({
                          id: p.id,
                          status: p.status === "blocked" ? "approved" : "blocked",
                        })
                      }
                    >
                      <Ban size={14} />

                      {p.status === "blocked" ? "Liberar" : "Bloquear"}
                    </button>

                    <button
                      className="btn-secondary h-9 px-3 text-xs text-destructive"
                      onClick={() => {
                        if (confirm(`Excluir o perfil de ${p.full_name}?`)) {
                          mDelete.mutate(p.id);
                        }
                      }}
                    >
                      <Trash2 size={14} />
                      Excluir
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {list.length === 0 && <p className="text-muted-foreground">Nenhum perfil encontrado.</p>}
          </div>
        </>
      ) : tab === "categories" ? (
        <CategoriesPanel categories={categories} />
      ) : (
        <DirectoryJoinPanel />
      )}
    </div>
  );
}

/* ============================================================
   ESTATÍSTICA
============================================================ */

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="surface-card p-4">
      <p className={`text-2xl font-extrabold ${highlight && value > 0 ? "text-primary" : ""}`}>{value}</p>

      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
    </div>
  );
}

/* ============================================================
   ABA
============================================================ */

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs transition ${
        active
          ? "border-primary/40 bg-primary/15 text-foreground"
          : "border-border text-muted-foreground hover:bg-surface-3"
      }`}
    >
      {children}
    </button>
  );
}

/* ============================================================
   STATUS
============================================================ */

function StatusBadge({ status }: { status: DirectoryStatus }) {
  const cls =
    status === "approved"
      ? "bg-emerald-500/15 text-emerald-400"
      : status === "pending"
        ? "bg-primary/15 text-primary"
        : "bg-destructive/15 text-destructive";

  return <span className={`rounded-full px-2 py-0.5 text-[10px] ${cls}`}>{STATUS_LABEL[status]}</span>;
}

/* ============================================================
   CATEGORIAS
============================================================ */

function CategoriesPanel({ categories }: { categories: DirectoryCategory[] }) {
  const qc = useQueryClient();

  const upsert = useServerFn(adminUpsertDirectoryCategory);

  const del = useServerFn(adminDeleteDirectoryCategory);

  const [name, setName] = useState("");

  const refresh = () => {
    qc.invalidateQueries({
      queryKey: ["admin", "directory-categories"],
    });

    qc.invalidateQueries({
      queryKey: ["directory"],
    });
  };

  const add = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          name: name.trim(),
          position: categories.length,
        },
      }),

    onSuccess: () => {
      setName("");

      toast.success("Categoria criada");

      refresh();
    },

    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      del({
        data: {
          id,
        },
      }),

    onSuccess: () => {
      toast.success("Categoria excluída");

      refresh();
    },

    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();

          if (name.trim().length < 2) {
            return;
          }

          add.mutate();
        }}
      >
        <input
          className="input-field max-w-sm"
          placeholder="Nova categoria"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <button className="btn-primary" disabled={add.isPending}>
          {add.isPending ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
          Adicionar
        </button>
      </form>

      <div className="grid gap-2 sm:grid-cols-2">
        {categories.map((c) => (
          <div key={c.id} className="surface-card flex items-center justify-between gap-3 p-3">
            <span className="truncate text-sm">{c.name}</span>

            <button
              className="btn-secondary h-9 px-3 text-xs text-destructive"
              onClick={() => {
                if (confirm(`Excluir a categoria ${c.name}?`)) {
                  remove.mutate(c.id);
                }
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   DIVULGAÇÃO — CONFIGURAÇÃO E IMAGENS RECEBIDAS
============================================================ */

function DirectoryJoinPanel() {
  const [config, setConfig] = useState<DirectoryJoinConfig>(EMPTY_DIRECTORY_JOIN_CONFIG);
  const [submissions, setSubmissions] = useState<DirectoryJoinSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function loadAll(showRefresh = false) {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [nextConfig, nextSubmissions] = await Promise.all([
        loadDirectoryJoinConfig(),
        listDirectoryJoinSubmissions(),
      ]);

      setConfig(nextConfig);
      setSubmissions(nextSubmissions);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível carregar a divulgação.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSave() {
    try {
      setSaving(true);
      const saved = await saveDirectoryJoinConfig(config);
      setConfig(saved);
      toast.success("Configurações da divulgação salvas.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar as configurações.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="surface-card space-y-5 p-5 sm:p-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
            Página Quero ser Parceiro
          </p>
          <h2 className="mt-1 text-xl font-semibold text-foreground">Configuração da divulgação</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            O vídeo e o formulário abaixo alimentam automaticamente a página de divulgação dos Aliados.
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-36 items-center justify-center">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : (
          <>
            <Field label="Link do vídeo de orientação">
              <input
                className="input-field"
                placeholder="Link do YouTube ou Google Drive"
                value={config.videoUrl}
                onChange={(e) => setConfig((current) => ({ ...current, videoUrl: e.target.value }))}
              />
            </Field>

            <Field label="Link do formulário">
              <input
                className="input-field"
                placeholder="https://forms.gle/..."
                value={config.formUrl}
                onChange={(e) => setConfig((current) => ({ ...current, formUrl: e.target.value }))}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <button type="button" className="btn-primary" disabled={saving} onClick={handleSave}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                Salvar configurações
              </button>

              {config.updatedAt && (
                <span className="text-xs text-muted-foreground">
                  Última atualização: {new Date(config.updatedAt).toLocaleString("pt-BR")}
                </span>
              )}
            </div>
          </>
        )}
      </section>

      <section className="surface-card space-y-5 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Uploads recebidos</p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">Fotos enviadas pelos usuários</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              As imagens permanecem no Storage atual do Supabase. Nenhuma tabela nova é criada.
            </p>
          </div>

          <button type="button" className="btn-secondary h-10 px-4" disabled={refreshing} onClick={() => loadAll(true)}>
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Atualizar
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-32 items-center justify-center">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : submissions.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface-2 p-6 text-center">
            <p className="font-medium text-foreground">Nenhuma foto enviada ainda.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Os novos uploads feitos na página Quero ser Parceiro aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {submissions.map((submission) => (
              <div
                key={submission.userId}
                className="flex flex-col gap-4 rounded-xl border border-border bg-surface-2 p-4 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-3">
                  <DirectoryPhoto value={submission.imageUrl} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">{submission.fullName || "Usuário"}</p>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{submission.email}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Enviado em {new Date(submission.updatedAt).toLocaleString("pt-BR")}
                  </p>
                </div>

                <div className="text-xs text-muted-foreground sm:text-right">
                  <p>Usuário</p>
                  <p className="mt-1 font-mono">{submission.userId.slice(0, 8)}…</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ============================================================
   FORMULÁRIO DO ALIADO
============================================================ */

function ProfileForm({
  value,
  categories,
  onSubmit,
  submitting,
}: {
  value: Partial<DirectoryProfile>;

  categories: DirectoryCategory[];

  onSubmit: (v: Partial<DirectoryProfile>) => void;

  submitting: boolean;
}) {
  const [s, setS] = useState<Partial<DirectoryProfile>>(value);

  const [uploading, setUploading] = useState(false);

  /* ============================================================
     UPLOAD
  ============================================================ */

  async function handleUpload(file: File) {
    setUploading(true);

    try {
      const url = await uploadDirectoryPhoto(file, "admin");

      setS((p) => ({
        ...p,
        photo_url: url,
      }));

      toast.success("Foto enviada");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();

        if ((s.full_name ?? "").trim().length < 2) {
          toast.error("Informe o nome do profissional.");

          return;
        }

        if (!(s.profession ?? "").trim()) {
          toast.error("Informe a profissão e especialidade.");

          return;
        }

        onSubmit(s);
      }}
    >
      {/* ===================================================== */}
      {/* BLOCO 1 — IDENTIDADE */}
      {/* ===================================================== */}

      <div className="surface-card space-y-5 p-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Bloco 1</p>

          <h3 className="mt-1 text-lg font-semibold text-foreground">Identidade do Aliado</h3>

          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Estas informações aparecem no primeiro bloco do perfil.
          </p>
        </div>

        <Field label="Foto do Aliado">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-28 w-24 overflow-hidden rounded-xl bg-surface-3">
              {s.photo_url ? (
                <DirectoryPhoto value={s.photo_url} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <UserRound size={24} className="text-muted-foreground" />
                </div>
              )}
            </div>

            <label className="btn-secondary cursor-pointer">
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}

              {uploading ? "Enviando..." : "Enviar foto"}

              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];

                  if (file) {
                    handleUpload(file);
                  }

                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </Field>

        <Field label="Nome completo">
          <input
            className="input-field"
            placeholder="Ex.: Jairo Sousa"
            value={s.full_name ?? ""}
            onChange={(e) =>
              setS({
                ...s,
                full_name: e.target.value,
              })
            }
          />
        </Field>

        <Field label="Profissão / especialidade">
          <input
            className="input-field"
            placeholder="Ex.: Publicitário / Designer Gráfico"
            value={s.profession ?? ""}
            onChange={(e) =>
              setS({
                ...s,
                profession: e.target.value,
              })
            }
          />
        </Field>

        <Field label="Categoria">
          <select
            className="input-field"
            value={s.category_id ?? ""}
            onChange={(e) =>
              setS({
                ...s,
                category_id: e.target.value,
              })
            }
          >
            <option value="">Sem categoria</option>

            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* ===================================================== */}
      {/* BLOCO 2 */}
      {/* ===================================================== */}

      <div className="surface-card space-y-4 p-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Bloco 2</p>

          <h3 className="mt-1 text-lg font-semibold text-foreground">Texto completo</h3>

          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Cole aqui todo o conteúdo textual do perfil. O sistema não separa nem interpreta o texto: parágrafos,
            listas, numeração e quebras de linha serão exibidos conforme forem digitados.
          </p>
        </div>

        <textarea
          className="input-field min-h-[420px] h-auto py-4 leading-7"
          rows={16}
          placeholder="Cole aqui o texto completo do perfil do Aliado..."
          value={s.presentation ?? ""}
          onChange={(e) =>
            setS({
              ...s,
              presentation: e.target.value,
            })
          }
        />
      </div>

      {/* ===================================================== */}
      {/* BLOCO 3 — PRÓXIMO PASSO */}
      {/* ===================================================== */}

      <div className="surface-card space-y-5 p-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Bloco 3</p>

          <h3 className="mt-1 text-lg font-semibold text-foreground">Escolha seu próximo passo</h3>

          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Estes campos alimentam diretamente os botões exibidos no final do perfil.
          </p>
        </div>

        <Field label="WhatsApp">
          <div className="relative">
            <MessageCircle
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <input
              className="input-field pl-10"
              placeholder="Ex.: 5598999999999"
              value={s.whatsapp ?? ""}
              onChange={(e) =>
                setS({
                  ...s,
                  whatsapp: e.target.value,
                })
              }
            />
          </div>

          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Botão exibido: <strong className="text-foreground">Quero resolver meu problema agora</strong>
          </p>
        </Field>

        <Field label="Instagram">
          <div className="relative">
            <Instagram
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <input
              className="input-field pl-10"
              placeholder="@usuario ou link completo"
              value={s.instagram ?? ""}
              onChange={(e) =>
                setS({
                  ...s,
                  instagram: e.target.value,
                })
              }
            />
          </div>

          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Botão exibido: <strong className="text-foreground">Conhecer meu portfólio no Instagram</strong>
          </p>
        </Field>
      </div>

      {/* ===================================================== */}
      {/* ADMINISTRAÇÃO */}
      {/* ===================================================== */}

      <div className="surface-card space-y-5 p-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Administração</p>

          <h3 className="mt-1 text-lg font-semibold text-foreground">Controle do perfil</h3>

          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Estas informações não aparecem como conteúdo do perfil público.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Situação">
            <select
              className="input-field"
              value={s.status ?? "approved"}
              onChange={(e) =>
                setS({
                  ...s,
                  status: e.target.value as DirectoryStatus,
                })
              }
            >
              <option value="approved">Aprovado</option>

              <option value="pending">Pendente</option>

              <option value="blocked">Bloqueado</option>
            </select>
          </Field>

          <Field label="Posição">
            <input
              type="number"
              min={0}
              className="input-field"
              value={s.position ?? 0}
              onChange={(e) =>
                setS({
                  ...s,
                  position: Number(e.target.value),
                })
              }
            />
          </Field>
        </div>

        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-2 px-4">
          <input
            type="checkbox"
            checked={s.featured ?? false}
            onChange={(e) =>
              setS({
                ...s,
                featured: e.target.checked,
              })
            }
          />

          <div>
            <p className="text-sm font-medium text-foreground">Exibir como destaque</p>

            <p className="text-[11px] text-muted-foreground">Marque para dar destaque manual a este Aliado.</p>
          </div>
        </label>
      </div>

      {/* ===================================================== */}
      {/* SALVAR */}
      {/* ===================================================== */}

      <div className="flex justify-end border-t border-border pt-5">
        <button className="btn-primary min-w-36" disabled={submitting}>
          {submitting && <Loader2 size={15} className="animate-spin" />}
          Salvar perfil
        </button>
      </div>
    </form>
  );
}
