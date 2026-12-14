import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { 
  Users, 
  Video, 
  AlertCircle, 
  Calendar, 
  TrendingUp, 
  Plus, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  ShieldCheck,
  UserPlus,
  Layout,
  Star,
  
} from "lucide-react";
import { getAdminDashboardSummary } from "@/lib/admin.functions";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from "recharts";

export const Route = createFileRoute("/_authenticated/admin/")({
  ssr: false,
  component: Overview,
  head: () => ({ meta: [{ title: "Painel" }] }),
});

function Overview() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-dashboard-summary"],
    queryFn: () => getAdminDashboardSummary(),
    staleTime: 60000,
  });

  if (isError) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <div>
          <h2 className="text-xl font-bold">Erro ao carregar o dashboard</h2>
          <p className="text-muted-foreground">Ocorreu um problema ao buscar os dados administrativos.</p>
        </div>
        <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Visão geral</h1>
        <p className="text-muted-foreground">Resumo da operação da plataforma.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard 
          label="Total de membros" 
          value={data?.members.total} 
          isLoading={isLoading} 
          icon={Users}
        />
        <StatCard 
          label="Membros ativos" 
          value={data?.members.active} 
          isLoading={isLoading} 
          icon={ShieldCheck}
          color="text-green-500"
        />
        <StatCard 
          label="Bloqueados" 
          value={data?.members.blocked} 
          isLoading={isLoading} 
          icon={AlertCircle}
          color="text-destructive"
        />
        <StatCard 
          label="Novos (30 dias)" 
          value={data?.members.newLast30Days} 
          isLoading={isLoading} 
          icon={TrendingUp}
          color="text-primary"
        />
        <StatCard 
          label="Conteúdos" 
          value={data?.contents.published} 
          isLoading={isLoading} 
          icon={Video}
        />
        <StatCard 
          label="Rascunhos" 
          value={data?.contents.draft} 
          isLoading={isLoading} 
          icon={Clock}
          color="text-yellow-500"
        />
      </div>

      {/* Precisa de Atenção */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <AlertCircle className="text-primary h-5 w-5" />
          Precisa de atenção
        </h2>
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          <AttentionCard 
            label="Eventos bloqueados" 
            count={data?.attention.blockedEvents} 
            isLoading={isLoading}
            to="/admin/eventos"
          />
          <AttentionCard 
            label="Conteúdos em rascunho" 
            count={data?.attention.draftContents} 
            isLoading={isLoading}
            to="/admin/conteudos"
          />
          <AttentionCard 
            label="Anúncios Aliados bloqueados" 
            count={data?.attention.blockedAliados} 
            isLoading={isLoading}
            to="/admin/aliados"
          />
        </div>
      </section>

      <div className="grid gap-8 grid-cols-1 lg:grid-cols-3">
        {/* Coluna Esquerda/Centro */}
        <div className="lg:col-span-2 space-y-8">
          {/* Gráfico */}
          <section className="surface-card p-6 space-y-4 border border-border/50">
            <h3 className="text-lg font-bold">Novos membros — últimos 30 dias</h3>
            <div className="h-[250px] w-full">
              {isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : data?.chartData && data.chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis 
                      dataKey="day" 
                      stroke="#888" 
                      fontSize={10}
                      tickFormatter={(val) => new Date(val).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                    />
                    <YAxis stroke="#888" fontSize={10} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                      labelFormatter={(label) => new Date(label).toLocaleDateString('pt-BR')}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {data.chartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.count > 0 ? '#bda86c' : '#333'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground italic">
                  Dados insuficientes para gerar o gráfico.
                </div>
              )}
            </div>
          </section>

          {/* Atividade Recente */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Clock className="text-primary h-5 w-5" />
              Atividade recente
            </h2>
            <div className="surface-card overflow-hidden border border-border/50">
              {isLoading ? (
                <div className="p-4 space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : data?.recentActivity && data.recentActivity.length > 0 ? (
                <div className="divide-y divide-border/50">
                  {data.recentActivity.map((act: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-4 hover:bg-surface-3 transition-colors">
                      <div className="flex items-center gap-3">
                        <ActivityIcon type={act.type} />
                        <div>
                          <p className="text-sm font-medium">{act.name}</p>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                            {act.type === 'member' ? 'Novo Cadastro' : 'Inscrição em Evento'}

                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(act.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground italic">
                  Nenhuma atividade recente.
                </div>
              )}
            </div>
          </section>

          {/* Resumo das Áreas */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Layout className="text-primary h-5 w-5" />
              Resumo das áreas
            </h2>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              <AreaCard 
                label="Área Principal" 
                stats={`${data?.areas.sociedade.modules} módulos • ${data?.areas.sociedade.contents} aulas`}
                to="/admin/modulos"
              />
              <AreaCard 
                label="Sessão Especial" 
                stats={`${data?.areas.sessao} sessões`}
                to="/admin/sessao-extra"
              />
              <AreaCard 
                label="Consultoria" 
                stats={`${data?.areas.consultoria} consultorias`}
                to="/admin/consultoria"
              />
              <AreaCard 
                label="Mentoria em Grupo" 
                stats={`${data?.areas.mentoriaGrupo} grupos`}
                to="/admin/mentoria-grupo"
              />
              <AreaCard 
                label="Mentoria Individual" 
                stats={`${data?.areas.mentoriaIndividual} mentorias`}
                to="/admin/mentoria-individual"
              />
              <AreaCard 
                label="Eventos" 
                stats={`${data?.areas.eventos} eventos ativos`}
                to="/admin/eventos"
              />
            </div>
          </section>
        </div>

        {/* Coluna Direita */}
        <div className="space-y-8">
          {/* Próximos Eventos */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Calendar className="text-primary h-5 w-5" />
              Próximos eventos
            </h2>
            <div className="space-y-3">
              {isLoading ? (
                <Skeleton className="h-[100px] w-full" />
              ) : data?.upcomingEvents && data.upcomingEvents.length > 0 ? (
                data.upcomingEvents.map((event: any) => (
                  <div key={event.id} className="surface-card p-4 space-y-2 border border-border/50 relative group">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-sm leading-tight group-hover:text-primary transition-colors">{event.title}</h4>
                      <Badge variant="outline" className="text-[10px] border-primary/20 text-primary">
                        {new Date(event.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users size={12} />
                        <span>{event.registrants} {event.limit ? `/ ${event.limit}` : ''} inscritos</span>
                      </div>
                      <Link to="/admin/eventos" className="hover:text-foreground underline">Ver lista</Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="surface-card p-6 text-center text-muted-foreground italic border border-dashed border-border">
                  Nenhum evento agendado.
                </div>
              )}
            </div>
          </section>

          {/* Afiliados */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Star className="text-primary h-5 w-5" />
              Embaixadores
            </h2>
            <div className="surface-card p-5 space-y-4 border border-border/50">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Status do Módulo</p>
                  <Badge variant="outline" className={data?.ambassadorSummary.active ? "border-green-500/20 text-green-500" : "border-destructive/20 text-destructive"}>
                    {data?.ambassadorSummary.active ? "ATIVO" : "INATIVO"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Link Eduzz</p>
                  <Badge variant="outline" className={data?.ambassadorSummary.hasUrl ? "border-primary/20 text-primary" : "border-amber-500/20 text-amber-500"}>
                    {data?.ambassadorSummary.hasUrl ? "CONFIGURADO" : "PENDENTE"}
                  </Badge>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="w-full text-xs h-8 border-primary/20 hover:border-primary/50">
                <Link to="/admin/embaixadores">Configurar Módulo</Link>
              </Button>
            </div>
          </section>


          {/* Ações Rápidas */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Plus className="text-primary h-5 w-5" />
              Ações rápidas
            </h2>
            <div className="grid grid-cols-1 gap-2">
              <QuickActionButton to="/admin/membros" label="Novo membro" icon={UserPlus} />
              <QuickActionButton to="/admin/eventos/novo" label="Novo evento" icon={Calendar} />
              <QuickActionButton to="/admin/conteudos" label="Novo conteúdo" icon={Video} />
              <QuickActionButton to="/admin/acessos" label="Gerenciar acessos" icon={ShieldCheck} />
              <QuickActionButton to="/admin/banners" label="Novo banner" icon={Layout} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, isLoading, icon: Icon, color = "text-foreground" }: any) {
  return (
    <div className="surface-card p-5 border border-border/50 relative overflow-hidden group">
      <div className="absolute right-2 top-2 opacity-5 group-hover:opacity-10 transition-opacity">
        <Icon size={40} />
      </div>
      <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground mb-2">{label}</p>
      {isLoading ? (
        <Skeleton className="h-9 w-20" />
      ) : (
        <p className={`text-3xl font-black ${color}`}>{value ?? 0}</p>
      )}
    </div>
  );
}

function AttentionCard({ label, count, isLoading, to }: any) {
  if (!isLoading && (!count || count === 0)) return null;
  
  return (
    <Link 
      to={to} 
      className="surface-card p-4 border border-destructive/20 bg-destructive/5 hover:bg-destructive/10 transition-all group"
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-bold uppercase text-destructive tracking-widest">Atenção</span>
        <AlertCircle size={14} className="text-destructive animate-pulse" />
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-medium text-foreground leading-tight">{label}</p>
          <p className="text-[10px] text-muted-foreground underline mt-1 group-hover:text-foreground">Revisar agora</p>
        </div>
        <p className="text-2xl font-black text-destructive">{count}</p>
      </div>
    </Link>
  );
}

function AreaCard({ label, stats, to }: any) {
  return (
    <Link 
      to={to} 
      className="surface-card p-4 border border-border/50 hover:border-primary/30 transition-all hover:bg-surface-3 group"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold text-foreground group-hover:text-primary transition-colors">{label}</span>
        <ArrowRight size={12} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
      </div>
      <p className="text-[10px] text-muted-foreground tracking-wide">{stats}</p>
    </Link>
  );
}

function QuickActionButton({ to, label, icon: Icon }: any) {
  return (
    <Button asChild variant="ghost" className="justify-start h-9 text-xs px-3 hover:bg-primary/10 hover:text-primary border border-transparent hover:border-primary/20">
      <Link to={to} className="flex items-center gap-2">
        <Icon size={14} />
        {label}
      </Link>
    </Button>
  );
}

function ActivityIcon({ type }: { type: string }) {
  switch (type) {
    case 'member': return <div className="p-2 rounded-full bg-blue-500/10 text-blue-500"><UserPlus size={14} /></div>;
    case 'event': return <div className="p-2 rounded-full bg-green-500/10 text-green-500"><CheckCircle2 size={14} /></div>;
    case 'ambassador': return <div className="p-2 rounded-full bg-primary/10 text-primary"><Star size={14} /></div>;
    default: return <div className="p-2 rounded-full bg-muted/10 text-muted"><Clock size={14} /></div>;
  }
}
