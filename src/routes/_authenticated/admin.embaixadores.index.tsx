import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getAmbassadorSettings, updateAmbassadorSettings } from "@/lib/ambassadors-config.functions";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, Upload, Link as LinkIcon, X, AlertCircle, ExternalLink } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { resolveStorageUrl } from "@/lib/storage-url";

export const Route = createFileRoute("/_authenticated/admin/embaixadores/")({
  ssr: false,
  component: AdminEmbaixadoresConfig,
  head: () => ({ meta: [{ title: "Configuração Embaixadores — Admin" }] }),
});

function AdminEmbaixadoresConfig() {
  const queryClient = useQueryClient();
  const fetchSettings = useServerFn(getAmbassadorSettings);
  const updateSettings = useServerFn(updateAmbassadorSettings);

  const { data: settings, isLoading } = useQuery({
    queryKey: ["ambassador-settings"],
    queryFn: () => fetchSettings(),
  });

  const [formData, setFormData] = useState({
    title: "Afiliados",
    subtitle: "Faça parte da nossa rede.",
    description: "",
    cover_image_url: "",
    button_label: "Quero ser Embaixador",
    external_url: "",
    status: "active" as "active" | "inactive",
  });

  const [uploading, setUploading] = useState(false);
  const [resolvedPhotoUrl, setResolvedPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setFormData({
        title: settings.title,
        subtitle: settings.subtitle,
        description: settings.description || "",
        cover_image_url: settings.cover_image_url || "",
        button_label: settings.button_label || "Quero ser Embaixador",
        external_url: settings.external_url || "",
        status: settings.status as "active" | "inactive",
      });
    }
  }, [settings]);

  useEffect(() => {
    if (formData.cover_image_url) {
      resolveStorageUrl(formData.cover_image_url).then((url) => setResolvedPhotoUrl(url || null));
    } else {
      setResolvedPhotoUrl(null);
    }
  }, [formData.cover_image_url]);

  const mutation = useMutation({
    mutationFn: (data: any) => updateSettings({ data }),
    onSuccess: () => {
      toast.success("Configurações salvas com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["ambassador-settings"] });
    },
    onError: (err: any) => toast.error(err.message || "Erro ao salvar configurações."),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const filePath = `ambassadors/${fileName}`;

      const { error: uploadError } = await supabase.storage.from("avatars").upload(filePath, file);

      if (uploadError) throw uploadError;

      const storedValue = `storage://avatars/${filePath}`;
      setFormData({ ...formData, cover_image_url: storedValue });
      toast.success("Imagem carregada com sucesso.");
    } catch (error: any) {
      toast.error("Erro no upload: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tighter">Configuração Embaixadores</h1>
        <p className="text-muted-foreground italic">
          Gerencie como o módulo de embaixadores é exibido para os membros.
        </p>
      </div>

      {!formData.external_url && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3 text-amber-500 text-sm font-medium animate-pulse">
          <AlertCircle size={18} />
          Cadastre o link externo de inscrição para habilitar o botão.
        </div>
      )}

      <div className="surface-card p-8 space-y-8 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label className="uppercase tracking-widest text-[10px] font-black">Título da Página</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="bg-surface-2 border-border/40 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label className="uppercase tracking-widest text-[10px] font-black">Subtítulo (Destaque)</Label>
            <Input
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              className="bg-surface-2 border-border/40 rounded-xl"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="uppercase tracking-widest text-[10px] font-black">Descrição / Pitch de Vendas</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Descreva as vantagens de ser um embaixador..."
            className="min-h-[120px] bg-surface-2 border-border/40 rounded-xl resize-none italic"
          />
        </div>

        <div className="space-y-2">
          <Label className="uppercase tracking-widest text-[10px] font-black">Imagem de Capa (Premium)</Label>
          <Tabs defaultValue="upload" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-surface-2">
              <TabsTrigger value="upload" className="gap-2">
                <Upload size={14} /> Upload
              </TabsTrigger>
              <TabsTrigger value="link" className="gap-2">
                <LinkIcon size={14} /> Link Direto
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upload" className="mt-4 space-y-4">
              {formData.cover_image_url ? (
                <div className="relative inline-flex max-w-full group rounded-lg overflow-hidden border border-primary/20">
                  <img
                    src={resolvedPhotoUrl || "/placeholder.svg"}
                    className="w-auto h-auto max-w-full max-h-[160px] sm:max-h-[190px] md:max-h-[220px] object-contain"
                    alt="Preview"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setFormData({ ...formData, cover_image_url: "" })}
                    >
                      <X size={14} className="mr-2" /> Remover
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center border-2 border-dashed border-border/40 rounded-2xl p-12 hover:border-primary/50 transition-colors bg-surface-2/50 cursor-pointer relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    disabled={uploading}
                  />
                  {uploading ? (
                    <Loader2 className="animate-spin text-primary" size={32} />
                  ) : (
                    <>
                      <Upload className="text-muted-foreground mb-4" size={32} />
                      <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                        Upload de Capa
                      </span>
                    </>
                  )}
                </div>
              )}
            </TabsContent>
            <TabsContent value="link" className="mt-4">
              <Input
                value={formData.cover_image_url}
                onChange={(e) => setFormData({ ...formData, cover_image_url: e.target.value })}
                placeholder="https://exemplo.com/imagem.jpg"
                className="bg-surface-2 border-border/40"
              />
            </TabsContent>
          </Tabs>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border/40">
          <div className="space-y-2">
            <Label className="uppercase tracking-widest text-[10px] font-black">Texto do Botão</Label>
            <Input
              value={formData.button_label}
              onChange={(e) => setFormData({ ...formData, button_label: e.target.value })}
              className="bg-surface-2 border-border/40 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label className="uppercase tracking-widest text-[10px] font-black">Link Externo (Eduzz)</Label>
            <div className="relative">
              <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                type="url"
                value={formData.external_url}
                onChange={(e) => setFormData({ ...formData, external_url: e.target.value })}
                placeholder="https://eduzz.com/..."
                className="pl-10 bg-surface-2 border-border/40 rounded-xl"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="uppercase tracking-widest text-[10px] font-black">Status do Módulo</Label>
          <select
            className="w-full h-11 bg-surface-2 border border-border/40 rounded-xl px-4 text-sm font-bold appearance-none outline-none focus:ring-1 focus:ring-primary/40"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
          >
            <option value="active">ATIVO (Visível para membros)</option>
            <option value="inactive">INATIVO (Mostrar mensagem de indisponibilidade)</option>
          </select>
        </div>

        <Button
          className="w-full h-14 bg-primary text-background font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
          onClick={() => mutation.mutate(formData)}
          disabled={mutation.isPending || uploading}
        >
          {mutation.isPending ? (
            <Loader2 className="animate-spin mr-2" size={20} />
          ) : (
            <Save className="mr-2" size={20} />
          )}
          Salvar Configurações
        </Button>
      </div>
    </div>
  );
}
