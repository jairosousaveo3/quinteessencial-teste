import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { upsertContent } from "@/lib/admin.functions";
import { ContentFormSimple, q, type ContentRow } from "./route";
import { supabase } from "@/integrations/supabase/client";
import { AdminFormPage, AdminFormCard } from "@/components/admin/admin-form-layout";


export const Route = createFileRoute("/_authenticated/admin/modulos/$id/aulas/$contentId/editar")({
  ssr: false,
  component: EditLessonPage,
  head: () => ({ meta: [{ title: "Editar Aula" }] }),
});

function EditLessonPage() {
  const { id: moduleId, contentId } = Route.useParams();
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertContent);

  const { data: lesson, isLoading } = useQuery({
    queryKey: ["admin", "content", contentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contents")
        .select("*")
        .eq("id", contentId)
        .single();
      if (error) throw new Error(error.message);
      return data as ContentRow;
    },
  });

  const { data: modules } = useSuspenseQuery(q);
  const module = modules.find((m) => m.id === moduleId);

  const save = useMutation({
    mutationFn: (v: Partial<ContentRow>) => upsert({ data: {
      id: contentId,
      module_id: moduleId,
      title: v.title ?? "",
      description: v.description ?? "",
      drive_url: v.drive_url ?? "",
      content_type: (v.content_type as "lesson") ?? "lesson",
      duration_text: v.duration_text ?? "",
      movie_url: v.movie_url ?? "",
      movie_title: v.movie_title ?? "",
      movie_note: v.movie_note ?? "",
      allow_download: v.allow_download ?? true,
      status: (v.status as "published" | "hidden") ?? "published",
      position: v.position ?? 0,
    } }),
    onSuccess: () => {
      toast.success("Aula atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "contents", moduleId] });
      qc.invalidateQueries({ queryKey: ["admin", "content", contentId] });
      if (module?.title.includes("Sessão Extraordinária")) {
        router.navigate({ to: "/admin/sessao-extra" });
      } else {
        router.navigate({ to: "/admin/modulos/$id/aulas", params: { id: moduleId } });
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!module) return <div className="p-8 text-center">Módulo não encontrado.</div>;
  if (isLoading) return <div className="p-8 text-center">Carregando aula...</div>;
  if (!lesson) return <div className="p-8 text-center">Aula não encontrada.</div>;

  return (
    <AdminFormPage
      title="Editar Aula"
      subtitle={`Módulo: ${module.title}`}
      backTo={module.title.includes("Sessão Extraordinária") ? "/admin/sessao-extra" : `/admin/modulos/${moduleId}/aulas`}
    >
      <AdminFormCard>
        <ContentFormSimple 
          value={lesson} 
          onSubmit={(v: Partial<ContentRow>) => save.mutate(v)} 
          submitting={save.isPending} 
        />
      </AdminFormCard>
    </AdminFormPage>
  );
}

