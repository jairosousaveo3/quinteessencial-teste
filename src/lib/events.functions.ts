import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/**
 * USER FUNCTIONS
 */

export const listEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("power_events" as any)
      .select("*")
      .is("deleted_at", null)
      .order("event_date", { ascending: true });

    if (error) throw error;
    return data as any[];
  });

export const getMyRegistrations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("event_registrations" as any)
      .select("*")
      .eq("user_id", context.userId);

    if (error) throw error;
    return data as any[];
  });

export const registerForEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ eventId: z.string() }).parse)
  .handler(async ({ context, data }) => {
    // Calling the secure RPC function
    const { error } = await context.supabase.rpc('register_for_power_event', {
      p_event_id: data.eventId
    });

    if (error) {
      // Postgres error messages from RAISE EXCEPTION are often in error.message
      throw new Error(error.message || "Erro ao realizar inscrição");
    }
    
    return { ok: true };
  });

export const cancelRegistration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ eventId: z.string() }).parse)
  .handler(async ({ context, data }) => {
    // Calling the secure RPC function
    const { error } = await context.supabase.rpc('cancel_power_event_registration', {
      p_event_id: data.eventId
    });

    if (error) {
      throw new Error(error.message || "Erro ao cancelar inscrição");
    }
    
    return { ok: true };
  });

/**
 * ADMIN FUNCTIONS
 */

async function assertAdmin(supabase: any, userId: string) {
  const { data: isAdmin, error } = await supabase.rpc('has_role', {
    _user_id: userId,
    _role: 'admin'
  });
  if (error || !isAdmin) {
    throw new Error("Acesso negado: Somente administradores podem realizar esta ação.");
  }
}

export const adminListEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    
    const { data, error } = await context.supabase
      .from("power_events" as any)
      .select(`
        *,
        event_registrations (id, status)
      `)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data as any[];
  });

export const adminUpsertEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    id: z.string().optional(),
    title: z.string().min(1),
    short_description: z.string().optional(),
    full_description: z.string().optional(),
    image_url: z.string().optional(),
    event_date: z.string(),
    event_time: z.string().optional(),
    location: z.string().optional(),
    event_type: z.enum(['presencial', 'online', 'hibrido']),
    event_link: z.string().optional(),
    registration_start: z.string().optional().nullable(),
    registration_end: z.string().optional().nullable(),
    participant_limit: z.number().optional().nullable(),
    status: z.enum(['active', 'blocked'])
  }).parse)
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);

    const { error } = await context.supabase
      .from("power_events" as any)
      .upsert({
        ...data,
        updated_at: new Date().toISOString()
      });

    if (error) throw error;
    return { ok: true };
  });

export const adminDeleteEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string() }).parse)
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);

    const { error } = await context.supabase
      .from("power_events" as any)
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);

    if (error) throw error;
    return { ok: true };
  });

export const adminListRegistrants = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ eventId: z.string() }).parse)
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);

    const { data: registrations, error: regError } = await context.supabase
      .from("event_registrations" as any)
      .select("*")
      .eq("event_id", data.eventId)
      .order("registration_date", { ascending: false });

    if (regError) throw regError;

    const userIds = registrations?.map((r: any) => r.user_id).filter(Boolean) || [];
    
    if (userIds.length === 0) return [];

    const { data: profiles, error: profError } = await context.supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url")
      .in("id", userIds);

    if (profError) throw profError;

    return (registrations || []).map((reg: any) => ({
      ...reg,
      profile: profiles?.find((p: any) => p.id === reg.user_id)
    }));
  });
