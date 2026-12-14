import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, ImagePlus, Loader2, PlayCircle, Upload } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { uploadDirectoryPhoto } from "@/lib/image-upload";
import { useResolvedStorageUrl } from "@/lib/storage-url";
import {
  EMPTY_DIRECTORY_JOIN_CONFIG,
  loadDirectoryJoinConfig,
  saveDirectoryJoinSubmission,
  type DirectoryJoinConfig,
} from "@/lib/directory-join-config";
import { Route as AuthRoute } from "@/routes/_authenticated/route";

export const Route = createFileRoute("/_authenticated/divulgar-servico")({
  ssr: false,

  component: DivulgarServico,

  head: () => ({
    meta: [
      {
        title: "Divulgue seus serviços — Parceiros",
      },
      {
        name: "description",
        content: "Envie suas informações para divulgar seus serviços nos Parceiros.",
      },
    ],
  }),
});

function DivulgarServico() {
  const ctx = AuthRoute.useRouteContext();
  const inputRef = useRef<HTMLInputElement>(null);

  const [config, setConfig] = useState<DirectoryJoinConfig>(EMPTY_DIRECTORY_JOIN_CONFIG);

  const [loadingConfig, setLoadingConfig] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const resolvedImageUrl = useResolvedStorageUrl(imageUrl);

  /*
    Aceita:
    - YouTube
    - YouTube Shorts
    - youtu.be
    - Google Drive
  */
  const video = getVideoEmbedUrl(config.videoUrl);

  useEffect(() => {
    let active = true;

    loadDirectoryJoinConfig()
      .then((value) => {
        if (active) {
          setConfig(value);
        }
      })
      .catch(() => {
        if (active) {
          setConfig(EMPTY_DIRECTORY_JOIN_CONFIG);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingConfig(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleImageUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem.");
      return;
    }

    try {
      setUploading(true);

      if (!ctx.userId) {
        throw new Error("Sessão expirada. Faça login novamente para enviar a imagem.");
      }

      const uploadedUrl = await uploadDirectoryPhoto(file, ctx.userId);

      await saveDirectoryJoinSubmission({
        userId: ctx.userId,
        fullName: ctx.profile.full_name,
        email: ctx.profile.email,
        imageUrl: uploadedUrl,
      });

      setImageUrl(uploadedUrl);

      toast.success("Imagem enviada com sucesso.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a imagem.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <AppShell
      title="Divulgue seus serviços"
      subtitle="Siga as etapas abaixo para fazer parte dos Parceiros."
      breadcrumbs={[
        {
          label: "Parceiros",
          to: "/profissionais",
        },
        {
          label: "Divulgue seus serviços",
        },
      ]}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* ===================================================== */}
        {/* VÍDEO */}
        {/* ===================================================== */}

        <section className="surface-card overflow-hidden">
          <div className="border-b border-border p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10">
                <PlayCircle size={20} className="text-primary" />
              </div>

              <div>
                <h2 className="font-semibold text-foreground">Antes de começar</h2>

                <p className="mt-0.5 text-sm text-muted-foreground">
                  Assista ao vídeo e veja como divulgar seus serviços.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {loadingConfig ? (
              <div className="grid aspect-video w-full place-items-center rounded-xl border border-border bg-surface-2">
                <Loader2 size={28} className="animate-spin text-primary" />
              </div>
            ) : video ? (
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-black sm:aspect-video">
                <iframe
                  src={video}
                  title="Como divulgar seus serviços"
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="grid aspect-video w-full place-items-center rounded-xl border border-border bg-surface-2">
                <div className="text-center">
                  <PlayCircle size={42} className="mx-auto mb-3 text-primary" />

                  <p className="font-medium text-foreground">Vídeo de orientação</p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    O vídeo ainda não foi configurado pelo administrador.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ===================================================== */}
        {/* FORMULÁRIO */}
        {/* ===================================================== */}

        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <div className="mb-2 flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-bold text-[var(--color-background)]">
                  1
                </span>

                <h2 className="font-semibold text-foreground">Preencha suas informações</h2>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Preencha o formulário com seus dados profissionais, serviços, contatos e demais informações solicitadas.
              </p>
            </div>

            {config.formUrl ? (
              <a
                href={config.formUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary h-11 shrink-0 px-5"
              >
                Preencher formulário
                <ExternalLink size={16} />
              </a>
            ) : (
              <button type="button" disabled className="btn-primary h-11 shrink-0 px-5 opacity-60">
                Preencher formulário
                <ExternalLink size={16} />
              </button>
            )}
          </div>
        </section>

        {/* ===================================================== */}
        {/* UPLOAD */}
        {/* ===================================================== */}

        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col gap-5">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-bold text-[var(--color-background)]">
                  2
                </span>

                <h2 className="font-semibold text-foreground">Envie sua imagem</h2>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Escolha a imagem que será utilizada na divulgação do seu perfil nos Parceiros.
              </p>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (file) {
                  handleImageUpload(file);
                }

                event.target.value = "";
              }}
            />

            {!imageUrl ? (
              <button
                type="button"
                className="btn-secondary h-12 w-full sm:w-fit sm:px-6"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                {uploading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Enviando imagem...
                  </>
                ) : (
                  <>
                    <Upload size={17} />
                    Upload de imagem
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-primary">
                  <CheckCircle2 size={17} />

                  <span className="font-medium">Imagem enviada com sucesso</span>
                </div>

                {resolvedImageUrl && (
                  <div className="max-w-sm overflow-hidden rounded-xl border border-border bg-surface-2">
                    <img src={resolvedImageUrl} alt="Imagem enviada" className="aspect-[4/3] w-full object-cover" />
                  </div>
                )}

                <button
                  type="button"
                  className="btn-secondary h-10 px-4 text-sm"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                >
                  {uploading ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
                  Trocar imagem
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

/* ============================================================
   CONVERSÃO DE LINK DE VÍDEO
============================================================ */

function getVideoEmbedUrl(value?: string | null) {
  if (!value) {
    return null;
  }

  const url = value.trim();

  if (!url) {
    return null;
  }

  /*
    GOOGLE DRIVE

    Aceita por exemplo:

    https://drive.google.com/file/d/ID_DO_ARQUIVO/view

    https://drive.google.com/file/d/ID_DO_ARQUIVO/view?usp=sharing

    e transforma em:

    https://drive.google.com/file/d/ID_DO_ARQUIVO/preview
  */

  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);

  if (driveMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }

  /*
    GOOGLE DRIVE — formato open?id=
  */

  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("drive.google.com")) {
      const id = parsed.searchParams.get("id");

      if (id) {
        return `https://drive.google.com/file/d/${id}/preview`;
      }
    }
  } catch {
    // Continua para os demais formatos.
  }

  /*
    YOUTUBE — youtu.be
  */

  const shortYoutube = url.match(/youtu\.be\/([^?&#/]+)/i);

  if (shortYoutube?.[1]) {
    return `https://www.youtube.com/embed/${shortYoutube[1]}`;
  }

  /*
    YOUTUBE — watch?v=
  */

  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtube.com")) {
      const videoId = parsed.searchParams.get("v");

      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }

      /*
        YOUTUBE SHORTS
      */

      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?#]+)/i);

      if (shortsMatch?.[1]) {
        return `https://www.youtube.com/embed/${shortsMatch[1]}`;
      }

      /*
        LINK EMBED JÁ PRONTO
      */

      const embedMatch = parsed.pathname.match(/\/embed\/([^/?#]+)/i);

      if (embedMatch?.[1]) {
        return `https://www.youtube.com/embed/${embedMatch[1]}`;
      }
    }
  } catch {
    return null;
  }

  return null;
}
