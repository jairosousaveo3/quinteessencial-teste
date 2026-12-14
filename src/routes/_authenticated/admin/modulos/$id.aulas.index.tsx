import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, FileVideo, Plus } from "lucide-react";
import { ModuleContentsManager, q } from "@/routes/_authenticated/admin/modulos/route";

export const Route = createFileRoute("/_authenticated/admin/modulos/$id/aulas/")({
  ssr: false,
  component: ModuleContentsPage,
  head: () => ({ meta: [{ title: "Aulas do Módulo" }] }),
});

function ModuleContentsPage() {
  const { id } = Route.useParams();
  const { data: modules } = useSuspenseQuery(q);
  const module = (modules as any[]).find((m) => m.id === id);

  if (!module) return <div className="p-8 text-center">Módulo não encontrado.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/admin/modulos" className="btn-secondary p-2 rounded-full">
          <ChevronLeft size={20} />
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <FileVideo size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Aulas e Materiais</h1>
            <p className="text-sm text-muted-foreground">Módulo: {module.title}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3 mb-4">
        <Link 
          to="/admin/modulos/$id/aulas-nova"
          params={{ id }}
          className="btn-primary bg-indigo-600 hover:bg-indigo-700 text-white border-none shadow-lg shadow-indigo-900/20 flex items-center gap-2"
        >
          <Plus size={16} /> Nova Aula
        </Link>
        <Link 
          to="/admin/materiais/novo"
          className="btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none shadow-lg shadow-emerald-900/20 flex items-center gap-2"
        >
          <Plus size={16} /> Novo Material
        </Link>
      </div>

      <div className="surface-card p-6">
        <ModuleContentsManager moduleId={id} />
      </div>
    </div>
  );
}
