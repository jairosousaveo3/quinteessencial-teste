import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Save, X, Upload, Link as LinkIcon } from "lucide-react";
import { toDisplayImageUrl } from "@/lib/drive";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { resolveStorageUrl } from "@/lib/storage-url";
import { useEffect } from "react";

const eventSchema = z.object({
  title: z.string().min(1, "O título é obrigatório"),
  short_description: z.string().optional(),
  full_description: z.string().optional(),
  image_url: z.string().optional(),
  event_date: z.string().min(1, "A data é obrigatória"),
  event_time: z.string().optional(),
  location: z.string().optional(),
  event_type: z.enum(["presencial", "online", "hibrido"]),
  event_link: z.string().optional(),
  registration_start: z.string().optional().nullable(),
  registration_end: z.string().optional().nullable(),
  participant_limit: z.number().optional().nullable(),
  status: z.enum(["active", "blocked"]),
});

export type EventFormValues = z.infer<typeof eventSchema>;

interface EventFormProps {
  initialValues?: Partial<EventFormValues>;
  onSubmit: (values: EventFormValues) => void;
  isLoading?: boolean;
}

export function EventForm({ initialValues, onSubmit, isLoading }: EventFormProps) {
  const [uploading, setUploading] = useState(false);
  const [resolvedImageUrl, setResolvedImageUrl] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      status: "active",
      event_type: "presencial",
      ...initialValues,
    },
  });

  const imageUrl = watch("image_url");

  useEffect(() => {
    if (imageUrl) {
      resolveStorageUrl(imageUrl).then(setResolvedImageUrl);
    } else {
      setResolvedImageUrl(null);
    }
  }, [imageUrl]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowedTypes.includes(file.type)) {
        throw new Error("Formato de arquivo não suportado. Use JPG, PNG, WEBP ou GIF.");
      }
      if (file.size > 25 * 1024 * 1024) {
        throw new Error("O arquivo deve ter no máximo 25MB.");
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const filePath = `events/${fileName}`;

      const { error: uploadError } = await supabase.storage.from("content").upload(filePath, file);

      if (uploadError) throw uploadError;

      const storedValue = `storage://content/${filePath}`;

      setValue("image_url", storedValue);
      toast.success("Imagem carregada com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao carregar imagem: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Título do Evento *
          </label>
          <input {...register("title")} className="input-field w-full" placeholder="Ex: Mentoria VIP em São Paulo" />
          {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
        </div>

        <div className="space-y-4 md:col-span-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider block">
            Thumbnail / Capa do Evento
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                <LinkIcon size={12} className="text-primary" />
                Link da Imagem
              </label>
              <input
                {...register("image_url")}
                className="input-field w-full h-11"
                placeholder="Cole a URL (Google Drive, etc.)"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                <Upload size={12} className="text-primary" />
                Carregar Arquivo
              </label>
              <div className="relative group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  disabled={uploading}
                />
                <div className="h-11 w-full border border-border border-dashed rounded-xl bg-surface-2 flex items-center justify-center gap-2 group-hover:bg-surface-3 group-hover:border-primary/50 transition-all text-xs text-muted-foreground">
                  {uploading ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <>
                      <Upload size={16} />
                      <span>{imageUrl ? "Alterar imagem..." : "Selecionar arquivo..."}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {imageUrl && (
            <div className="relative group inline-flex max-w-full rounded-lg overflow-hidden border border-border bg-surface-3 shadow-sm">
              <img
                src={resolvedImageUrl || toDisplayImageUrl(imageUrl) || "/placeholder.svg"}
                className="w-auto h-auto max-w-full max-h-[160px] sm:max-h-[190px] md:max-h-[220px] object-contain"
                alt="Preview"
              />
              <button
                type="button"
                onClick={() => setValue("image_url", "")}
                className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Data do Evento *
          </label>
          <input type="date" {...register("event_date")} className="input-field w-full" />
          {errors.event_date && <p className="text-xs text-red-500">{errors.event_date.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Horário (Opcional)
          </label>
          <input type="time" {...register("event_time")} className="input-field w-full" />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Local / Modalidade
          </label>
          <input {...register("location")} className="input-field w-full" placeholder="Ex: São Paulo - SP ou Online" />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Tipo do Evento</label>
          <select {...register("event_type")} className="input-field w-full">
            <option value="presencial">Presencial</option>
            <option value="online">Online</option>
            <option value="hibrido">Híbrido</option>
          </select>
        </div>

        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Resumo (Cards)</label>
          <textarea
            {...register("short_description")}
            className="input-field w-full min-h-[80px]"
            placeholder="Breve descrição que aparece no card do evento..."
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Descrição Completa
          </label>
          <textarea
            {...register("full_description")}
            className="input-field w-full min-h-[150px]"
            placeholder="Informações detalhadas sobre o evento..."
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Link (Opcional)
          </label>
          <input
            {...register("event_link")}
            className="input-field w-full"
            placeholder="URL para transmissão, mapa ou página externa"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Limite de Participantes
          </label>
          <input
            type="number"
            {...register("participant_limit", { valueAsNumber: true })}
            className="input-field w-full"
            placeholder="Deixe vazio para ilimitado"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Status</label>
          <select {...register("status")} className="input-field w-full">
            <option value="active">Ativo</option>
            <option value="blocked">Bloqueado (Suspenso)</option>
          </select>
        </div>
      </div>

      <div className="pt-4 flex justify-end gap-3">
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full sm:w-auto h-12 px-8 font-black tracking-widest uppercase bg-[#bda86c] hover:bg-[#a6935c] text-black shadow-lg shadow-black/20"
        >
          {isLoading ? <Loader2 className="animate-spin mr-2" size={18} /> : <Save className="mr-2" size={18} />}
          Salvar Evento
        </button>
      </div>
    </form>
  );
}
