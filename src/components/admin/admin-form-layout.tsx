import React, { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Loader2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { resolveStorageUrl } from "@/lib/storage-url";
import { toDisplayImageUrl } from "@/lib/drive";
import { Button } from "@/components/ui/button";

/**
 * Standard page wrapper for admin forms
 */
export function AdminFormPage({ 
  children, 
  backTo, 
  title, 
  subtitle,
  maxWidth = "max-w-3xl"
}: { 
  children: React.ReactNode; 
  backTo: string; 
  title: string; 
  subtitle?: string;
  maxWidth?: "max-w-2xl" | "max-w-3xl" | "max-w-4xl";
}) {
  return (
    <div className={cn("w-full mx-auto space-y-6", maxWidth)}>
      <div className="flex items-center gap-4">
        <Link 
          to={backTo as any} 
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-2 text-muted-foreground hover:bg-surface-3 hover:text-foreground transition-colors"
        >
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

/**
 * Standard field wrapper with label
 */
export function AdminField({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 pl-0.5">
        {label}
      </label>
      {children}
    </div>
  );
}

/**
 * Standard card for form content
 */
export function AdminFormCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("surface-card p-4 sm:p-6 space-y-6", className)}>
      {children}
    </div>
  );
}

/**
 * Standard image upload field with storage integration
 */
export function AdminUploadField({ 
  value, 
  onChange, 
  bucket = "module-covers",
  pathPrefix = ""
}: { 
  value: string; 
  onChange: (url: string) => void;
  bucket?: string;
  pathPrefix?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [resolvedPreview, setResolvedPreview] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  useEffect(() => {
    if (value && value.startsWith("storage://")) {
      resolveStorageUrl(value).then(setResolvedPreview);
    } else {
      setResolvedPreview(toDisplayImageUrl(value));
    }
  }, [value]);

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      setAspectRatio(naturalWidth / naturalHeight);
    }
  };

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `${pathPrefix ? pathPrefix + '/' : ''}${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
      if (error) throw error;
      onChange(`storage://${bucket}/${fileName}`);
      toast.success("Imagem enviada");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      {resolvedPreview && (
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div 
            className="relative overflow-hidden rounded-lg border border-border/50 bg-surface-3 shadow-sm group inline-flex max-w-full"
          >
            <a 
              href={resolvedPreview} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="block"
              title="Clique para ver em tamanho real"
            >
              <img 
                src={resolvedPreview} 
                onLoad={onImageLoad}
                referrerPolicy="no-referrer" 
                alt="Preview" 
                className="w-auto h-auto max-w-full max-h-[160px] sm:max-h-[190px] md:max-h-[220px] object-contain transition-transform duration-300 group-hover:scale-105" 
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <Upload size={16} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </a>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setAspectRatio(null);
              }}
              className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-destructive backdrop-blur-sm transition-all shadow-md z-10"
              title="Remover imagem"
            >
              <X size={12} />
            </button>
          </div>
          
          <div className="flex-1 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1">Prévia da Capa</p>
            <p className="text-[10px] text-muted-foreground leading-tight max-w-[200px]">
              A miniatura preserva a proporção original da imagem. Clique para ampliar.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <label className="flex-1">
          <div className={cn(
            "flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-surface-2 px-4 text-sm font-medium text-muted-foreground hover:bg-surface-3 hover:border-primary/30 transition-all",
            uploading && "opacity-50 cursor-not-allowed"
          )}>
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
            {uploading ? "Enviando..." : resolvedPreview ? "Trocar imagem" : "Enviar imagem"}
          </div>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
              e.target.value = "";
            }}
          />
        </label>
        
        {!showUrlInput && (
          <Button
            type="button"
            variant="outline"
            className="h-12 border-2"
            onClick={() => setShowUrlInput(true)}
          >
            Colar URL
          </Button>
        )}
      </div>

      {showUrlInput && (
        <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex gap-2">
            <input
              className="input-field h-11 bg-surface-2"
              placeholder="https://..."
              value={value.startsWith("storage://") ? "" : value}
              onChange={(e) => onChange(e.target.value)}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0"
              onClick={() => setShowUrlInput(false)}
            >
              <X size={18} />
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground px-1">Insira a URL direta da imagem.</p>
        </div>
      )}
    </div>
  );
}

/**
 * Standard Save button for admin forms
 */
export function AdminSubmitButton({ 
  submitting, 
  label = "Salvar", 
  className 
}: { 
  submitting: boolean; 
  label?: string;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      disabled={submitting}
      className={cn(
        "w-full h-12 text-base font-bold bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-lg shadow-black/20",
        className
      )}
    >
      {submitting ? (
        <>
          <Loader2 size={20} className="mr-2 animate-spin" />
          Salvando...
        </>
      ) : (
        label
      )}
    </Button>
  );
}
