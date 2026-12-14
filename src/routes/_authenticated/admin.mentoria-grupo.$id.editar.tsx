import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Save, Loader2, PlayCircle, Plus, Pencil, Trash2, Paperclip, ExternalLink } from "lucide-react";
import { upsertMentorshipGroup, deleteMentorshipContent, deleteMentorshipAttachment } from "@/lib/admin.functions";
import { MentorshipGroupForm } from "@/components/mentorship-group-forms";
import { supabase } from "@/integrations/supabase/client";

const mentorshipGroupQueryOptions = (id: string) => queryOptions({
  queryKey: ["admin", "mentorship_groups", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("mentorship_groups").select("*").eq("id", id).single();
    if (error) throw new Error(error.message);
    return data as any;
  }
});

export const Route = createFileRoute("/_authenticated/admin/mentoria-grupo/$id/editar")({
  ssr: false,
  loader: ({ context, params }) => {
    (context as any).queryClient.ensureQueryData(mentorshipGroupQueryOptions(params.id));
  },
  component: EditarItemMentoria,
  head: () => ({ meta: [{ title: "Editar Item — Mentoria em Grupo" }] }),
});

function EditarItemMentoria() {
  const { id } = Route.useParams();
  const { data: group } = useSuspenseQuery(mentorshipGroupQueryOptions(id));
  const qc = useQueryClient();
  const router = useRouter();
  const upsert = useServerFn(upsertMentorshipGroup);

  const save = useMutation({
    mutationFn: (input: any) => upsert({ data: {
      id,
      title: input.title ?? "",
      description: input.description ?? "",
      cover_image_url: input.cover_image_url ?? "",
      status: (input.status as "published" | "hidden") ?? "published",
      position: input.position ?? 0,
      duration: input.duration ?? "",
    } }),
    onSuccess: () => {
      toast.success("Mentoria atualizada");
      qc.invalidateQueries({ queryKey: ["admin", "mentorship_groups"] });
      router.navigate({ to: "/admin/mentoria-grupo" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/admin/mentoria-grupo" className="p-2 hover:bg-surface-3 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-black">Editar Mentoria em Grupo</h1>
        </div>

        <div className="surface-card p-6">
          <MentorshipGroupForm 
            value={group} 
            onSubmit={(v) => save.mutate(v)} 
            submitting={save.isPending} 
            submitButtonClassName="bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-black/20"
          />
        </div>

        <div className="surface-card p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <PlayCircle className="text-primary" />
              Aulas da Mentoria
            </h2>
            <Link to="/admin/mentoria-grupo/nova-aula" search={{ groupId: id }} className="btn-primary py-2 px-4 text-sm">
              <Plus size={16} /> Nova Aula
            </Link>
          </div>

          <MentorshipContentManager groupId={id} />
        </div>
      </div>
    </div>
  );
}

function MentorshipContentManager({ groupId }: { groupId: string }) {
  const qc = useQueryClient();
  const delContent = useServerFn(deleteMentorshipContent);
  const key = ["admin", "mentorship_contents", groupId];

  const { data: contents = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mentorship_contents")
        .select("*")
        .eq("group_id", groupId)
        .order("position", { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as any[];
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => delContent({ data: { id } }),
    onSuccess: () => {
      toast.success("Aula excluída");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="flex justify-center p-4"><Loader2 className="animate-spin text-primary" size={20} /></div>;

  return (
    <div className="space-y-4">
      {contents.map((c: any) => (
        <div key={c.id} className="surface-card bg-surface-2/40 border-border/20 overflow-hidden group hover:border-primary/20 transition-all">
          <div className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-surface-3 flex items-center justify-center shrink-0 border border-border/30">
              <PlayCircle size={20} className="text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-base truncate">{c.title}</h4>
              <p className="text-[10px] text-muted-foreground uppercase tracking-[0.15em] font-medium mt-0.5">
                Posição {c.position} • {c.status === 'published' ? 'Publicada' : 'Oculta'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link 
                to="/admin/mentoria-grupo/aulas/$contentId/editar"
                params={{ contentId: c.id }}
                className="p-2.5 rounded-lg bg-surface-3 hover:bg-surface-4 text-muted-foreground hover:text-foreground transition-all border border-border/30"
                title="Editar Aula"
              >
                <Pencil size={16} />
              </Link>
              <button
                onClick={() => { if(confirm("Excluir aula?")) remove.mutate(c.id); }}
                className="p-2.5 rounded-lg bg-surface-3 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all border border-border/30"
                title="Excluir Aula"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
          
          <div className="px-4 pb-4 border-t border-border/10 pt-4 bg-surface-3/30">
            <div className="flex items-center justify-between mb-3">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <Paperclip size={12} className="text-primary" />
                Materiais Complementares
              </h5>
              <Link 
                to="/admin/mentoria-grupo/novo-material"
                search={{ groupId: groupId, contentId: c.id }}
                className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline flex items-center gap-1"
              >
                <Plus size={10} /> Adicionar
              </Link>
            </div>
            <MentorshipAttachmentsManager contentId={c.id} />
          </div>
        </div>
      ))}
      {contents.length === 0 && (
        <div className="text-center py-12 px-4 border-2 border-dashed border-border/30 rounded-2xl bg-surface-2/20">
          <PlayCircle size={32} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground font-medium">Nenhuma aula cadastrada nesta mentoria.</p>
          <Link to="/admin/mentoria-grupo/nova-aula" search={{ groupId: groupId }} className="text-primary text-xs font-bold uppercase tracking-widest mt-2 inline-block hover:underline">
            Adicionar primeira aula
          </Link>
        </div>
      )}
    </div>
  );
}

function MentorshipAttachmentsManager({ contentId }: { contentId: string }) {
  const qc = useQueryClient();
  const removeAttachment = useServerFn(deleteMentorshipAttachment);
  const key = ["mentorship-admin", "attachments", contentId];
  
  const { data: attachments = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mentorship_attachments")
        .select("id, title, kind, drive_url")
        .eq("content_id", contentId)
        .order("position");
      if (error) throw new Error(error.message);
      return (data || []) as any[];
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

  if (isLoading) return <div className="h-4 w-24 bg-surface-4 animate-pulse rounded" />;
  if (attachments.length === 0) return <p className="text-[10px] text-muted-foreground/50 italic">Nenhum material cadastrado.</p>;

  return (
    <div className="space-y-2">
      {attachments.map((attachment) => (
        <div key={attachment.id} className="flex items-center gap-3 p-2 rounded-lg bg-surface-2/60 border border-border/20 group/att transition-all hover:border-primary/20">
          <div className="w-7 h-7 rounded bg-surface-4 flex items-center justify-center shrink-0">
            <Paperclip size={12} className="text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate text-foreground/90">{attachment.title}</p>
            <p className="text-[9px] text-muted-foreground uppercase tracking-tight">{attachment.kind}</p>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover/att:opacity-100 transition-opacity">
            <a 
              href={attachment.drive_url} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="p-1.5 rounded bg-surface-4 hover:bg-surface-5 text-muted-foreground hover:text-primary transition-colors"
              title="Abrir Material"
            >
              <ExternalLink size={12} />
            </a>
            <button 
              type="button" 
              className="p-1.5 rounded bg-surface-4 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
              onClick={() => { if (confirm("Excluir material?")) remove.mutate(attachment.id); }}
              title="Excluir Material"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
