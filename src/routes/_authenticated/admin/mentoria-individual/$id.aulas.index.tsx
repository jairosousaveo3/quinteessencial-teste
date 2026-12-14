import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Users, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { deleteMentorshipIndividualContent, deleteMentorshipIndividualAttachment } from "@/lib/admin.functions";
import { 
  AdminContentRow, 
  AdminAttachmentItem,
  AdminManagementHeader 
} from "@/components/admin/admin-management-layout";

export const Route = createFileRoute("/_authenticated/admin/mentoria-individual/$id/aulas/")({
  ssr: false,
  component: IndividualMentorshipContentsPage,
  head: () => ({ meta: [{ title: "Aulas da Mentoria Individual — Admin" }] }),
});

function IndividualMentorshipContentsPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const delContent = useServerFn(deleteMentorshipIndividualContent);
  const router = useRouter();

  const { data: group } = useQuery({
    queryKey: ["admin", "mentorship_individual_groups", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("mentorship_individual_groups").select("title").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: contents = [], isLoading } = useQuery({
    queryKey: ["admin", "mentorship_individual_contents", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mentorship_individual_contents")
        .select("*")
        .eq("group_id", id)
        .order("position", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const remove = useMutation({
    mutationFn: (contentId: string) => delContent({ data: { id: contentId } }),
    onSuccess: () => {
      toast.success("Aula excluída");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_individual_contents", id] });
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_individual_groups"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-8">
      <AdminManagementHeader 
        title="Aulas e Materiais"
        subtitle={`Mentoria Individual: ${group?.title || "..."}`}
        icon={Users}
        backTo="/admin/mentoria-individual"
        actions={
          <>
            <Link 
              to="/admin/mentoria-individual/nova-aula"
              search={{ groupId: id } as any}
              className="btn-admin-lesson flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Nova Aula
            </Link>
            <Link 
              to="/admin/mentoria-individual/novo-material"
              search={{ groupId: id, contentId: "" } as any}
              className="btn-admin-material flex items-center gap-2 font-bold px-5"
            >
              <Plus size={16} /> Novo Material
            </Link>
          </>
        }
      />

      <div className="surface-card p-6">
        <div className="w-full space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 flex items-center gap-2 w-full">
              <div className="h-px flex-1 bg-border/30" />
              AULAS DESTA MENTORIA
              <div className="h-px flex-1 bg-border/30" />
            </h4>
          </div>

          <div className="grid gap-2">
            {contents.map((c) => (
              <AdminContentRow
                key={c.id}
                id={c.id}
                title={c.title}
                type={c.content_type as any}
                status={c.status as any}
                position={c.position ?? undefined}
                onEdit={() => {
                  router.navigate({ 
                    to: "/admin/mentoria-individual/aulas/$contentId/editar", 
                    params: { contentId: c.id } 
                  });
                }}
                onDelete={() => {
                  if (confirm("Excluir aula?")) remove.mutate(c.id);
                }}
                onAddMaterial={() => {
                  router.navigate({ 
                    to: "/admin/mentoria-individual/novo-material",
                    search: { groupId: id, contentId: c.id }
                  });
                }}
                attachmentsManager={<IndividualMentorshipAttachmentsManager contentId={c.id} />}
              />
            ))}
            {contents.length === 0 && !isLoading && (
              <div className="text-center py-12 px-4 surface-card bg-surface-2/20 border-dashed border-2 border-border/40 rounded-3xl">
                <Users size={32} className="mx-auto mb-4 text-muted-foreground/20" />
                <p className="text-sm font-medium text-muted-foreground">Nenhuma aula cadastrada nesta mentoria.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function IndividualMentorshipAttachmentsManager({ contentId }: { contentId: string }) {
  const qc = useQueryClient();
  const removeAttachment = useServerFn(deleteMentorshipIndividualAttachment);
  const key = ["mentorship-individual-admin", "attachments", contentId];
  
  const { data: attachments = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mentorship_individual_attachments")
        .select("id, title, kind, drive_url")
        .eq("content_id", contentId)
        .order("position");
      if (error) throw new Error(error.message);
      return data || [];
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeAttachment({ data: { id } }),
    onSuccess: () => {
      toast.success("Material excluído");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (attachments.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {attachments.map((attachment) => (
        <AdminAttachmentItem
          key={attachment.id}
          title={attachment.title}
          kind={attachment.kind as any}
          driveUrl={attachment.drive_url}
          onDelete={() => {
            if (confirm("Excluir este material?")) remove.mutate(attachment.id);
          }}
        />
      ))}
    </div>
  );
}
