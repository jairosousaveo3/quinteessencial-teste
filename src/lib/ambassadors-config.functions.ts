import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function getAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function assertAdmin(supabase: Awaited<ReturnType<typeof getAdmin>>, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Acesso restrito ao administrador.");
}

export const getAmbassadorSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("ambassador_module_settings")
      .select("*")
      .maybeSingle();
    
    if (error) throw error;
    return data;
  });

export const updateAmbassadorSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    title: z.string().min(1),
    subtitle: z.string().min(1),
    description: z.string().optional().nullable(),
    cover_image_url: z.string().optional().nullable(),
    button_label: z.string().min(1),
    external_url: z.string().url().optional().nullable(),
    status: z.enum(['active', 'inactive']),
  }).parse)
  .handler(async ({ context, data }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    
    const { data: existing } = await admin.from("ambassador_module_settings").select("id").maybeSingle();
    
    if (existing) {
      await admin.from("ambassador_module_settings").update(data).eq("id", existing.id);
    } else {
      await admin.from("ambassador_module_settings").insert(data);
    }
    return { ok: true };
  });
