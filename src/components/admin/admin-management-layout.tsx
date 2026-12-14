import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, ArrowLeft, Search, Pencil, Trash2, Paperclip, ExternalLink, PlayCircle, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { toDisplayImageUrl } from "@/lib/drive";
import { contentTypeLabel } from "@/lib/content-types";

/**
 * Standard Header for Management Pages
 */
export function AdminManagementHeader({
  title,
  subtitle,
  icon: Icon = Plus,
  actions,
  backTo = "/inicio"
}: {
  title: string;
  subtitle?: string;
  icon?: any;
  actions?: React.ReactNode;
  backTo?: string;
}) {
  return (
    <div className="space-y-6">
      <div className="mb-4">
        <Link 
          to={backTo as any} 
          className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors group"
        >
          <div className="w-6 h-6 rounded-full bg-surface-3 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors">
            <ArrowLeft size={14} />
          </div>
          Voltar ao app
        </Link>
      </div>
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-lg shadow-primary/5">
            <Icon size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm text-muted-foreground font-medium">{subtitle}</p>}
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      </div>
    </div>
  );
}

/**
 * Standard Card for listing Items (Modules, Sessions, Groups)
 */
export function AdminManagementCard({
  id,
  title,
  coverImageUrl,
  icon: Icon,
  status,
  position,
  details,
  onEdit,
  onDelete,
  children,
  expandedLabel = "Conteúdos cadastrados",
  collapsible = false,
  defaultExpanded = true
}: {
  id: string;
  title: string;
  coverImageUrl?: string | null;
  icon?: any;
  status: string;
  position?: number;
  details?: React.ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  children?: React.ReactNode;
  expandedLabel?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const toggle = () => {
    if (collapsible) setIsExpanded(!isExpanded);
  };

  return (
    <div className={cn(
      "surface-card p-0 overflow-hidden bg-surface-2/30 border-border/40 group hover:border-primary/20 transition-all shadow-sm",
      collapsible && "cursor-pointer"
    )} onClick={toggle}>
      <div className="p-4 sm:p-6 border-b border-border/50 bg-surface-2/40">
        <div className="flex flex-col gap-4 group/inner">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {collapsible && (
              <div className="shrink-0 text-muted-foreground/60 group-hover:text-primary transition-colors">
                {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
              </div>
            )}
            
            {Icon ? (
              <div className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 flex items-center justify-center rounded-xl bg-primary/5 border border-primary/10 text-primary/70 shadow-inner group-hover/inner:text-primary transition-colors">
                <Icon size={24} strokeWidth={2.5} />
              </div>
            ) : (
              <div className="h-12 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-lg sm:rounded-xl bg-surface-3 border border-border/30 shadow-inner">
                {toDisplayImageUrl(coverImageUrl) ? (
                  <img
                    src={toDisplayImageUrl(coverImageUrl)!}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover/inner:scale-110"
                    alt=""
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center opacity-20">
                    <PlayCircle size={20} />
                  </div>
                )}
              </div>
            )}
            
            <div className="min-w-0 flex-1">
              <h3 className="font-black text-base sm:text-lg tracking-tight truncate md:whitespace-normal md:line-clamp-2">{title}</h3>
              {/* Desktop Metadata */}
              <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                {position !== undefined && (
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                    Ordem {position}
                  </span>
                )}
                <span className={cn(
                  "text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5",
                  status === "published" ? "text-emerald-500" : "text-amber-500"
                )}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", status === "published" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]")} />
                  {status === "published" ? "Publicado" : "Oculto"}
                </span>
                {details}
              </div>
            </div>

            {/* Desktop Actions */}
            <div className="hidden sm:flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={onEdit}
                className="btn-secondary h-9 px-4 gap-2 flex items-center text-xs font-bold border-border/40 hover:border-primary/30"
              >
                <Pencil size={14} className="text-primary/70" /> 
                Editar
              </button>
              <button
                onClick={onDelete}
                className="btn-secondary h-9 w-9 p-0 text-destructive/70 hover:text-destructive hover:bg-destructive/10 border-border/40 flex items-center justify-center"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {/* Mobile Metadata & Actions */}
          <div className="flex sm:hidden flex-col gap-3 mt-1 pl-0">
             {/* Metadata Row */}
             <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {position !== undefined && (
                  <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 px-1.5 py-0.5 rounded-md bg-surface-3 border border-border/30">
                    Ordem {position}
                  </span>
                )}
                <span className={cn(
                  "text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5",
                  status === "published" ? "text-emerald-500" : "text-amber-500"
                )}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", status === "published" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]")} />
                  {status === "published" ? "Publicado" : "Oculto"}
                </span>
                {details}
              </div>

              {/* Actions Row */}
              <div className="grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={onEdit}
                  className="btn-secondary h-10 w-full gap-2 flex items-center justify-center text-xs font-bold border-border/40 hover:border-primary/30 bg-surface-3/50"
                >
                  <Pencil size={14} className="text-primary/70" /> 
                  Editar
                </button>
                <button
                  onClick={onDelete}
                  className="btn-secondary h-10 w-full gap-2 flex items-center justify-center text-destructive/70 hover:text-destructive hover:bg-destructive/10 border-border/40 bg-surface-3/50"
                >
                  <Trash2 size={14} />
                  Excluir
                </button>
              </div>
          </div>
        </div>
      </div>

      {(!collapsible || isExpanded) && (
        <div className="p-3 sm:p-6 bg-surface-1/30">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/40 mb-3 sm:mb-5 flex items-center gap-2">
            <div className="h-px flex-1 bg-border/30" />
            {expandedLabel}
            <div className="h-px flex-1 bg-border/30" />
          </p>
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Standard Row for Contents (Lessons)
 */
export function AdminContentRow({
  id,
  title,
  type,
  status,
  position,
  onEdit,
  onDelete,
  onAddMaterial,
  attachmentsManager
}: {
  id: string;
  title: string;
  type: string;
  status: string;
  position?: number;
  onEdit: () => void;
  onDelete: () => void;
  onAddMaterial: () => void;
  attachmentsManager?: React.ReactNode;
}) {
  return (
    <div className="surface-card bg-surface-2/40 border-border/30 overflow-hidden group hover:border-primary/20 transition-all shadow-sm mb-2 last:mb-0">
      <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg sm:rounded-xl bg-surface-3 flex items-center justify-center shrink-0 border border-border/30 shadow-inner group-hover:bg-primary/5 transition-colors">
            <PlayCircle size={18} className="text-muted-foreground/60 group-hover:text-primary transition-colors" />
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm sm:text-base tracking-tight line-clamp-2 sm:truncate">{title}</h4>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
              <span className="text-[9px] text-muted-foreground/60 font-black uppercase tracking-widest">
                {contentTypeLabel(type as any)}
              </span>
              <span className="w-1 h-1 rounded-full bg-border/50" />
              <span className={cn(
                "text-[9px] font-black uppercase tracking-widest",
                status === "published" ? "text-emerald-500/80" : "text-amber-500/80"
              )}>
                {status === "published" ? "Publicada" : "Oculta"}
              </span>
              {position !== undefined && (
                <>
                  <span className="w-1 h-1 rounded-full bg-border/50" />
                  <span className="text-[9px] text-muted-foreground/60 font-black uppercase tracking-widest">
                    Pos. {position}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            onClick={onAddMaterial}
            className="p-2 rounded-lg bg-surface-3 hover:bg-surface-4 text-primary transition-all border border-border/30 shadow-sm"
            title="Adicionar Material"
          >
            <Paperclip size={14} />
          </button>
          <button
            onClick={onEdit}
            className="p-2 rounded-lg bg-surface-3 hover:bg-surface-4 text-muted-foreground hover:text-foreground transition-all border border-border/30 shadow-sm"
            title="Editar Aula"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={onDelete}
            className="p-2 rounded-lg bg-surface-3 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all border border-border/30 shadow-sm"
            title="Excluir Aula"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Mobile Actions */}
        <div className="grid grid-cols-3 gap-2 sm:hidden pt-1 border-t border-border/10">
          <button
            onClick={onAddMaterial}
            className="h-10 rounded-lg bg-surface-3 hover:bg-surface-4 text-primary transition-all border border-border/30 shadow-sm flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider"
          >
            <Paperclip size={14} />
            Anexar
          </button>
          <button
            onClick={onEdit}
            className="h-10 rounded-lg bg-surface-3 hover:bg-surface-4 text-muted-foreground hover:text-foreground transition-all border border-border/30 shadow-sm flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider"
          >
            <Pencil size={14} />
            Editar
          </button>
          <button
            onClick={onDelete}
            className="h-10 rounded-lg bg-surface-3 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all border border-border/30 shadow-sm flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider"
          >
            <Trash2 size={14} />
            Excluir
          </button>
        </div>
      </div>
      
      {attachmentsManager && (
        <div className="px-4 pb-4 border-t border-border/10 pt-3 bg-surface-3/20">
          {attachmentsManager}
        </div>
      )}
    </div>
  );
}

/**
 * Standard Empty State
 */
export function AdminEmptyState({
  message,
  actionLabel,
  onAction,
  icon: Icon = Plus
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: any;
}) {
  return (
    <div className="surface-card p-12 text-center border-2 border-dashed border-border/40 bg-surface-2/20 rounded-3xl group">
      <div className="w-16 h-16 rounded-2xl bg-surface-3 flex items-center justify-center mx-auto mb-4 border border-border/30 group-hover:bg-primary/5 transition-colors">
        <Icon size={32} className="text-muted-foreground/20 group-hover:text-primary/30 transition-colors" />
      </div>
      <p className="text-sm font-medium text-muted-foreground mb-4">{message}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="btn-primary py-2 px-6 text-xs font-black uppercase tracking-widest bg-[#bda86c] hover:bg-[#a6935c] text-black border-none rounded-xl shadow-lg shadow-black/20"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Standard Attachment Manager item
 */
export function AdminAttachmentItem({
  title,
  kind,
  driveUrl,
  onDelete
}: {
  title: string;
  kind: string;
  driveUrl: string;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 p-2 sm:p-2.5 rounded-lg bg-surface-2/50 border border-border/20 group/att transition-all hover:border-primary/20 mb-1.5 last:mb-0 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-surface-4 flex items-center justify-center shrink-0 border border-border/30">
          <Paperclip size={12} className="text-primary/70" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold truncate text-foreground/90 tracking-tight sm:whitespace-normal sm:line-clamp-2">{title}</p>
          <p className="text-[9px] text-muted-foreground uppercase font-black tracking-widest opacity-60">{kind}</p>
        </div>
        
        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-1 opacity-0 group-hover/att:opacity-100 transition-all transform translate-x-2 group-hover/att:translate-x-0">
          <a 
            href={driveUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="p-1.5 rounded-lg bg-surface-4 hover:bg-surface-5 text-muted-foreground hover:text-primary transition-colors border border-border/30"
            title="Abrir Material"
          >
            <ExternalLink size={12} />
          </a>
          <button 
            type="button" 
            className="p-1.5 rounded-lg bg-surface-4 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors border border-border/30"
            onClick={onDelete}
            title="Excluir Material"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Mobile Actions */}
      <div className="flex sm:hidden items-center gap-2 pt-1 border-t border-border/10">
        <a 
          href={driveUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="flex-1 h-8 rounded-lg bg-surface-4 text-muted-foreground hover:text-primary transition-colors border border-border/30 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider"
        >
          <ExternalLink size={12} />
          Abrir
        </a>
        <button 
          type="button" 
          className="flex-1 h-8 rounded-lg bg-surface-4 text-muted-foreground hover:text-red-500 transition-colors border border-border/30 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider"
          onClick={onDelete}
        >
          <Trash2 size={12} />
          Excluir
        </button>
      </div>
    </div>
  );
}
