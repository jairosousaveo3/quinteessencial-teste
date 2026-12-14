import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  directoryProfileInput,
  directoryCategoryInput,
  idInput,
  statusInput,
  featuredInput,
  saveDirectoryProfileInput,
} from "@/lib/directory-schemas";

export const saveMyDirectoryProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => saveDirectoryProfileInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/lib/directory-admin.server");
    const userId = context.userId;

    // 1. Localizar anúncio existente exclusivo por user_id
    const { data: existing } = await supabaseAdmin
      .from("directory_profiles")
      .select("id, status")
      .eq("user_id", userId)
      .maybeSingle();

    // 2. Definir campos administrativos protegidos (não aceitar do frontend)
    const payload = {
      ...data,
      user_id: userId,
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      // 3. Edição segura: não alterar status, featured ou position
      const { error } = await supabaseAdmin
        .from("directory_profiles")
        .update(payload)
        .eq("id", existing.id);
      
      if (error) throw new Error(error.message);
      return { ok: true, id: existing.id };
    } else {
      // 4. Criação segura: backend define valores iniciais
      const { data: row, error } = await supabaseAdmin
        .from("directory_profiles")
        .insert({
          ...payload,
          status: "approved",
          featured: false,
          position: 0,
        })
        .select("id")
        .single();
      
      if (error) throw new Error(error.message);
      return { ok: true, id: row.id };
    }
  });

export const adminListDirectory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin, assertAdmin } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const { data, error } = await supabaseAdmin
      .from("directory_profiles")
      .select("*")
      .order("featured", { ascending: false })
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminUpsertDirectoryProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => directoryProfileInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, assertAdmin } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const { id, ...rest } = data;
    const payload = { ...rest, photo_url: rest.photo_url || null, category_id: rest.category_id || null };
    if (id) {
      const { error } = await supabaseAdmin.from("directory_profiles").update(payload).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true, id };
    }
    const { data: row, error } = await supabaseAdmin
      .from("directory_profiles")
      .insert({ ...payload, status: payload.status ?? "approved" })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const adminSetDirectoryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => statusInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, assertAdmin } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("directory_profiles")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSetDirectoryFeatured = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => featuredInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, assertAdmin } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("directory_profiles")
      .update({ featured: data.featured })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteDirectoryProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => idInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, assertAdmin } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin.from("directory_profiles").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminUpsertDirectoryCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => directoryCategoryInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, assertAdmin, slugify } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const payload = { name: data.name, slug: slugify(data.name), position: data.position };
    if (data.id) {
      const { error } = await supabaseAdmin.from("directory_categories").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await supabaseAdmin
      .from("directory_categories")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const adminDeleteDirectoryCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => idInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, assertAdmin } = await import("@/lib/directory-admin.server");
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin.from("directory_categories").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
