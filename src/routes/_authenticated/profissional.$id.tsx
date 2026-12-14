import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, type QueryClient } from "@tanstack/react-query";
import { ArrowLeft, Instagram, MessageCircle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { useResolvedStorageUrl } from "@/lib/storage-url";
import { initialsOf, whatsappLink, type DirectoryProfile } from "@/lib/directory";

const profileQuery = (id: string) =>
  queryOptions({
    queryKey: ["directory", "profile", id],

    queryFn: async () => {
      const { data, error } = await supabase.from("directory_profiles").select("*").eq("id", id).maybeSingle();

      if (error) {
        throw new Error(error.message);
      }

      if (!data) {
        throw notFound();
      }

      return data as DirectoryProfile;
    },
  });

export const Route = createFileRoute("/_authenticated/profissional/$id")({
  ssr: false,

  loader: ({ context, params }) => {
    (context as { queryClient: QueryClient }).queryClient.ensureQueryData(profileQuery(params.id));
  },

  component: ProfilePage,

  errorComponent: ({ error }) => (
    <div className="p-8 text-destructive" role="alert">
      {error.message}
    </div>
  ),

  notFoundComponent: () => <div className="p-8">Profissional não encontrado.</div>,

  head: () => ({
    meta: [
      {
        title: "Parceiros",
      },
      {
        name: "description",
        content: "Conheça os profissionais que fazem parte dos Parceiros.",
      },
    ],
  }),
});

function ProfilePage() {
  const { id } = Route.useParams();
  const { data: profile } = useSuspenseQuery(profileQuery(id));

  const resolvedPhotoUrl = useResolvedStorageUrl(profile.photo_url);
  const whatsapp = whatsappLink(profile.whatsapp);
  const instagramUrl = normalizeInstagramUrl(profile.instagram);

  return (
    <AppShell title="Parceiros" subtitle="Conecte-se com profissionais da nossa comunidade.">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          to="/profissionais"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={15} />
          Voltar aos Parceiros
        </Link>

        {/* ===================================================== */}
        {/* BLOCO 01 — CABEÇALHO */}
        {/* ===================================================== */}

        <section className="surface-card overflow-hidden">
          <div className="flex min-h-[160px] flex-col gap-5 p-4 sm:flex-row sm:items-center sm:gap-6 md:min-h-[150px] md:px-5 md:py-4 lg:min-h-[160px] lg:px-6 lg:py-4">
            <div className="flex shrink-0 justify-center sm:justify-start">
              <div className="relative h-[125px] w-[100px] overflow-hidden rounded-xl bg-surface-3 md:h-[120px] md:w-[96px] lg:h-[130px] lg:w-[104px]">
                {resolvedPhotoUrl ? (
                  <img
                    src={resolvedPhotoUrl}
                    alt={`Foto de ${profile.full_name}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="text-3xl font-bold text-muted-foreground">{initialsOf(profile.full_name)}</span>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/10 via-transparent to-transparent" />
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <div className="mb-2 h-px w-10 bg-primary/70" />

              <h1 className="max-w-4xl text-3xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {profile.full_name}
              </h1>

              {profile.profession && (
                <p className="mt-2 max-w-3xl text-base font-medium leading-relaxed text-primary sm:text-base lg:text-lg">
                  {profile.profession}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ===================================================== */}
        {/* BLOCO 02 — TEXTO COMPLETO */}
        {/* ===================================================== */}

        {profile.presentation && (
          <section className="surface-card p-6 sm:p-8 lg:p-10">
            <div className="mx-auto max-w-4xl">
              <div className="mb-6">
                <div className="mb-4 h-px w-16 bg-primary/70" />

                <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary">Sobre meu trabalho</p>
              </div>

              <div className="text-base leading-8 text-muted-foreground sm:text-lg sm:leading-9">
                {renderFormattedText(profile.presentation)}
              </div>
            </div>
          </section>
        )}

        {/* ===================================================== */}
        {/* BLOCO 03 — PRÓXIMO PASSO */}
        {/* ===================================================== */}

        {(whatsapp || instagramUrl) && (
          <section className="surface-card overflow-hidden">
            <div className="p-6 sm:p-8 lg:p-10">
              <div className="mx-auto max-w-4xl">
                <div className="mb-6">
                  <div className="mb-4 h-px w-16 bg-primary/70" />

                  <p className="mb-2 text-sm font-semibold uppercase tracking-[0.15em] text-primary">Fale comigo</p>

                  <h2 className="text-2xl font-bold text-foreground sm:text-3xl">Escolha seu próximo passo</h2>

                  <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
                    Entre em contato e explique de forma objetiva o que você precisa resolver.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  {whatsapp && (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 text-sm font-semibold text-white shadow-lg shadow-[#25D366]/10 transition-all duration-200 hover:bg-[#20bd5a] hover:shadow-[#25D366]/20"
                    >
                      <MessageCircle size={18} />
                      Quero resolver meu problema agora
                    </a>
                  )}

                  {instagramUrl && (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#833AB4] px-6 text-sm font-semibold text-white shadow-lg shadow-[#833AB4]/10 transition-all duration-200 hover:bg-[#6f3198] hover:shadow-[#833AB4]/20"
                    >
                      <Instagram size={18} />
                      Conhecer meu portfólio no Instagram
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );

  function renderFormattedText(text?: string | null) {
    if (!text) {
      return null;
    }

    const lines = text.split(/\r?\n/);

    return lines.map((line, lineIndex) => {
      if (!line.trim()) {
        return <div key={`empty-${lineIndex}`} className="h-5" />;
      }

      const parts = line.split(/(\*\*.*?\*\*)/g);

      return (
        <p key={`line-${lineIndex}`} className="mb-1">
          {parts.map((part, partIndex) => {
            const isBold = part.startsWith("**") && part.endsWith("**");

            if (isBold) {
              return (
                <strong key={`part-${partIndex}`} className="font-bold text-foreground">
                  {part.slice(2, -2)}
                </strong>
              );
            }

            return <span key={`part-${partIndex}`}>{part}</span>;
          })}
        </p>
      );
    });
  }
}

function normalizeInstagramUrl(value?: string | null) {
  if (!value) return null;

  const clean = value.trim();
  if (!clean) return null;

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }

  const username = clean
    .replace(/^@/, "")
    .replace(/^instagram\.com\//, "")
    .replace(/^www\.instagram\.com\//, "")
    .replace(/\/+$/, "");

  if (!username) return null;

  return `https://www.instagram.com/${username}`;
}
