import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListRegistrants } from "@/lib/events.functions";
import { ArrowLeft, Loader2, User, Mail, Calendar } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/eventos/$id/inscritos")({
  ssr: false,
  component: EventRegistrants,
  head: () => ({ meta: [{ title: "Inscritos no Evento — Admin" }] }),
});

function EventRegistrants() {
  const { id } = useParams({ from: "/_authenticated/admin/eventos/$id/inscritos" });
  const list = useServerFn(adminListRegistrants);

  const { data: registrants = [], isLoading } = useQuery({
    queryKey: ["admin", "events", "registrants", id],
    queryFn: () => list({ data: { eventId: id } }),
  });

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link to={"/admin/eventos" as any} className="p-2 hover:bg-surface-3 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-black uppercase tracking-tight">Lista de Inscritos</h1>
        </div>

        {isLoading ? (
          <div className="grid place-items-center p-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
        ) : (
          <div className="surface-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-3">
                <tr className="text-muted-foreground uppercase text-[10px] tracking-wider">
                  <th className="p-4 text-left font-bold">Membro</th>
                  <th className="p-4 text-left font-bold">E-mail</th>
                  <th className="p-4 text-left font-bold">Data Inscrição</th>
                  <th className="p-4 text-left font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {registrants.map((r: any) => (
                  <tr key={r.id} className="hover:bg-surface-2 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/20 text-primary grid place-items-center text-xs font-bold">
                          {r.profile?.avatar_url ? (
                            <img src={r.profile.avatar_url} className="h-full w-full rounded-full object-cover" alt="" />
                          ) : (
                            <User size={14} />
                          )}
                        </div>
                        <span className="font-medium text-foreground">{r.profile?.full_name || 'Usuário'}</span>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Mail size={14} className="text-primary/40" />
                        {r.profile?.email}
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-primary/40" />
                        {new Date(r.registration_date).toLocaleDateString('pt-BR')}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${r.status === 'registered' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                        {r.status === 'registered' ? 'Inscrito' : 'Cancelado'}
                      </span>
                    </td>
                  </tr>
                ))}
                {registrants.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-20 text-center text-muted-foreground italic">Nenhum registro encontrado para este evento.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
