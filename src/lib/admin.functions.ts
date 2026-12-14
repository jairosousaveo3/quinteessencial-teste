import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { processDriveUrl } from "@/lib/drive";
import { timingSafeEqual } from "node:crypto";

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

async function assertDeveloper(supabase: Awaited<ReturnType<typeof getAdmin>>, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "developer" as any)
    .maybeSingle();
  if (error || !data) throw new Error("Acesso restrito ao desenvolvedor.");
}

/**
 * Helper to resolve the application URL.
 * Prioritizes APP_URL env var, then infers from request headers.
 */
function getAppUrl() {
  const envUrl = process.env.APP_URL;
  if (envUrl) return envUrl;

  const request = getRequest();
  if (request) {
    const protocol = request.headers.get("x-forwarded-proto") || "https";
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (host) return `${protocol}://${host}`;
  }

  // Fallback for development if everything else fails
  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:8080";
  }

  throw new Error("Configuração do sistema incompleta (APP_URL ausente).");
}

// ---- Bootstrap: create first admin if none exists ----

/**
 * Internal helper to verify the bootstrap token using timing-safe comparison.
 * The token is read from SERVER-SIDE environment variables only.
 */
function verifyBootstrapToken(providedToken: string) {
  const serverToken = process.env.ADMIN_BOOTSTRAP_TOKEN;

  if (!serverToken) {
    throw new Error("Provisionamento administrativo não está habilitado.");
  }

  try {
    const providedBuffer = Buffer.from(providedToken);
    const serverBuffer = Buffer.from(serverToken);

    if (providedBuffer.length !== serverBuffer.length || !timingSafeEqual(providedBuffer, serverBuffer)) {
      throw new Error("Token de bootstrap inválido.");
    }
  } catch (e) {
    throw new Error("Token de bootstrap inválido.");
  }
}

export const bootstrapAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        full_name: z.string().trim().min(1).max(120),
        email: z.string().trim().email(),
        password: z.string().min(6).max(72),
        bootstrap_token: z.string().min(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    // 1. Verify token before any DB access
    verifyBootstrapToken(data.bootstrap_token);

    const admin = await getAdmin();
    const attemptId = crypto.randomUUID();

    // 2. Persistent claim via RPC
    const { data: claimSuccess, error: claimError } = await admin.rpc("claim_admin_bootstrap", {
      p_attempt_id: attemptId,
    });

    if (claimError || !claimSuccess) {
      throw new Error(
        "Uma operação de provisionamento já está em curso ou administrador já existe. Tente novamente em 5 minutos.",
      );
    }

    let createdUserId: string | null = null;

    try {
      // 3. Create first admin user
      const created = await admin.auth.admin.createUser({
        email: data.email,
        password: data.password,
        email_confirm: true,
        user_metadata: { full_name: data.full_name },
      });

      if (created.error || !created.data.user) {
        throw new Error(created.error?.message ?? "Falha ao criar usuário na autenticação");
      }

      createdUserId = created.data.user.id;

      // 4. Create profile
      const { error: profileError } = await admin.from("profiles").upsert({
        id: createdUserId,
        email: data.email,
        full_name: data.full_name,
        status: "active",
      });

      if (profileError) throw new Error(`Falha ao criar perfil: ${profileError.message}`);

      // 5. Assign roles: member + admin + developer
      const { error: roleError } = await admin.from("user_roles").upsert(
        [
          { user_id: createdUserId, role: "member" as const },
          { user_id: createdUserId, role: "admin" as const },
          { user_id: createdUserId, role: "developer" as const },
        ],
        { onConflict: "user_id,role" },
      );

      if (roleError) throw new Error(`Falha ao atribuir cargos: ${roleError.message}`);

      // 6. Complete bootstrap
      const { data: completeSuccess, error: completeError } = await admin.rpc("complete_admin_bootstrap", {
        p_attempt_id: attemptId,
      });

      if (completeError || !completeSuccess) {
        throw new Error("Falha ao finalizar o provisionamento no banco de dados.");
      }

      return { ok: true };
    } catch (err: any) {
      console.error("[Bootstrap] Error during provisioning:", err);

      // Rollback attempt
      if (createdUserId) {
        const { error: deleteError } = await admin.auth.admin.deleteUser(createdUserId);
        if (deleteError) {
          console.error("[Bootstrap] CRITICAL: Failed to delete orphaned user:", deleteError);
          // Mark as failed if we can't clean up
          await admin.rpc("release_admin_bootstrap", {
            p_attempt_id: attemptId,
            p_mark_failed: true,
          });
          throw new Error("O provisionamento falhou e requer verificação manual antes de nova tentativa.");
        }
      }

      // Safe release for retry
      await admin.rpc("release_admin_bootstrap", {
        p_attempt_id: attemptId,
        p_mark_failed: false,
      });

      throw new Error(err.message || "Erro interno durante o bootstrap.");
    }
  });

// ---- Member CRUD ----
export const createMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        full_name: z.string().trim().min(1).max(120),
        email: z.string().trim().email(),
        status: z.enum(["active", "blocked"]).default("active"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const finalAppUrl = getAppUrl();

    // 1. Check if user already exists in profiles (business logic)
    const { data: existingProfile } = await admin.from("profiles").select("id").eq("email", data.email).maybeSingle();

    if (existingProfile) {
      throw new Error("Um membro com este e-mail já existe.");
    }

    // 2. Invite user via Supabase Auth
    // The handle_new_user trigger creates the profile and role
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(data.email, {
      data: {
        full_name: data.full_name,
      },
      redirectTo: `${finalAppUrl}/redefinir-senha`,
    });

    if (inviteError || !inviteData.user) {
      throw new Error(inviteError?.message ?? "Falha ao enviar convite.");
    }

    const uid = inviteData.user.id;

    // 3. Status handling - If status was blocked, ensure it's set in profile
    // Although the trigger should handle it via initial_status in metadata if implemented correctly,
    // we perform a safe update here to be sure.
    if (data.status === "blocked") {
      const { error: profileError } = await admin.from("profiles").update({ status: "blocked" }).eq("id", uid);

      if (profileError) {
        throw new Error(`Falha ao definir status do membro: ${profileError.message}`);
      }

      const { error: banError } = await admin.auth.admin.updateUserById(uid, { ban_duration: "876000h" });

      if (banError) {
        throw new Error(`Falha ao bloquear usuário no Auth: ${banError.message}`);
      }
    }

    return { ok: true, id: uid };
  });

export const updateMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        full_name: z.string().trim().min(1).max(120).optional(),
        status: z.enum(["active", "blocked"]).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const updates: { full_name?: string; status?: "active" | "blocked" } = {};
    if (data.full_name !== undefined) updates.full_name = data.full_name;
    if (data.status !== undefined) updates.status = data.status;

    if (Object.keys(updates).length) {
      const { error } = await admin.from("profiles").update(updates).eq("id", data.id);
      if (error) throw new Error(`Falha ao atualizar perfil: ${error.message}`);
    }

    if (data.status === "blocked") {
      const { error } = await admin.auth.admin.updateUserById(data.id, { ban_duration: "876000h" });
      if (error) console.error("[Admin Functions] Failed to ban user in Auth:", error);
    } else if (data.status === "active") {
      const { error } = await admin.auth.admin.updateUserById(data.id, { ban_duration: "none" });
      if (error) console.error("[Admin Functions] Failed to unban user in Auth:", error);
    }

    return { ok: true };
  });

export const deleteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    if (data.id === context.userId) throw new Error("Você não pode excluir a própria conta.");
    const res = await admin.auth.admin.deleteUser(data.id);
    if (res.error) throw new Error(res.error.message);
    return { ok: true };
  });

// ---- Role management ----
export const setMemberRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        role: z.enum(["admin", "member"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    if (data.user_id === context.userId && data.role === "member") {
      throw new Error("Você não pode remover seu próprio acesso de administrador.");
    }
    if (data.role === "admin") {
      const { error } = await admin
        .from("user_roles")
        .upsert({ user_id: data.user_id, role: "admin" }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await admin.from("user_roles").delete().eq("user_id", data.user_id).eq("role", "admin");
      if (error) throw new Error(error.message);
      const { error: insertError } = await admin
        .from("user_roles")
        .upsert({ user_id: data.user_id, role: "member" }, { onConflict: "user_id,role" });
      if (insertError) throw new Error(insertError.message);
    }
    return { ok: true };
  });

export const resendMemberInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        email: z.string().email(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const finalAppUrl = getAppUrl();

    // Check if profile exists to confirm user is in our database
    const { data: profile } = await admin.from("profiles").select("id").eq("email", data.email).maybeSingle();
    if (!profile) throw new Error("Membro não encontrado no banco de dados.");

    // Send password reset email which serves as the access link for existing members
    const { error: resetError } = await admin.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${finalAppUrl}/redefinir-senha`,
    });

    if (resetError) {
      // Handle rate limits or other Supabase Auth errors
      if (resetError.status === 429) {
        throw new Error("Muitas tentativas. Por favor, aguarde alguns minutos antes de tentar novamente.");
      }
      throw new Error(`Não foi possível enviar o link de acesso: ${resetError.message}`);
    }

    return { ok: true };
  });

// ---- Modules CRUD ----
const moduleInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(""),
  cover_image_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = moduleInput.parse(d);
    if (parsed.title.includes("Sessão Extraordinária")) {
      throw new Error(
        "Módulos da trilha principal não podem conter 'Sessão Extraordinária' no título. Use a área dedicada.",
      );
    }
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const payload = {
      title: data.title,
      description: data.description,
      cover_image_url: data.cover_image_url || null,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("modules").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("modules").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("modules").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Contents CRUD ----
const contentInput = z.object({
  id: z.string().uuid().optional(),
  module_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  description: z
    .string()
    .trim()
    .max(4000)
    .default("")
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  drive_url: z.string().trim().url().max(2000),
  content_type: z.enum([
    "lesson",
    "support_video",
    "pdf",
    "presentation",
    "document",
    "image",
    "complementary_material",
  ]),
  duration_text: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_url: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_note: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  allow_download: z.boolean().default(true),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = contentInput.parse(d);
    // Validation to ensure it belongs to 'modules' table
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    // Structural validation: Ensure module exists in correct table
    const { data: module } = await admin.from("modules").select("id").eq("id", data.module_id).single();
    if (!module) throw new Error("Módulo de destino não encontrado na Área Principal.");

    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido. Verifique se o compartilhamento está habilitado.");
    const payload = {
      module_id: data.module_id,
      title: data.title,
      description: data.description,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      content_type: data.content_type,
      duration_text: data.duration_text || null,
      movie_url: data.movie_url || null,
      movie_title: data.movie_title || null,
      movie_note: data.movie_note || null,
      allow_download: data.allow_download,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("contents").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("contents").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("contents").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Access management ----
export const setMemberAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        member_id: z.string().uuid(),
        content_id: z.string().uuid(),
        content_type: z.enum([
          "module",
          "consultancy",
          "mentorship_individual",
          "mentorship",
          "extra_session",
          "event",
        ]),
        granted: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    let table = "";
    let idCol = "";

    switch (data.content_type) {
      case "module":
        table = "member_module_access";
        idCol = "module_id";
        break;
      case "consultancy":
        table = "consultancy_access";
        idCol = "group_id";
        break;
      case "mentorship_individual":
        table = "mentorship_individual_access";
        idCol = "group_id";
        break;
      case "mentorship":
        table = "mentorship_access";
        idCol = "group_id";
        break;
      case "extra_session":
        table = "extra_session_access";
        idCol = "session_id";
        break;
      case "event":
        table = "event_registrations";
        idCol = "event_id";
        break;
    }

    if (data.granted) {
      if (data.content_type === "event") {
        const { error } = await admin.from("event_registrations").upsert(
          {
            user_id: data.member_id,
            event_id: data.content_id,
            status: "registered",
          },
          { onConflict: "event_id,user_id" },
        );
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from(table as any).upsert(
          {
            member_id: data.member_id,
            [idCol]: data.content_id,
            granted: true,
          } as any,
          { onConflict: `member_id,${idCol}` },
        );
        if (error) throw new Error(error.message);
      }
    } else {
      const { error } = await admin
        .from(table as any)
        .delete()
        .eq(data.content_type === "event" ? "user_id" : "member_id", data.member_id)
        .eq(idCol, data.content_id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const listMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(1000).default(20),
        search: z.string().optional(),
        status: z.enum(["active", "blocked"]).optional(),
        excludeAdmins: z.boolean().optional().default(false),
      })
      .parse(d || {}),
  )
  .handler(async ({ data: { page, pageSize, search, status, excludeAdmins }, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = admin.from("profiles").select("id, full_name, email, status, created_at", { count: "exact" });

    if (excludeAdmins) {
      const { data: adminRoles, error: adminRolesError } = await admin
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      if (adminRolesError) throw new Error(adminRolesError.message);

      const adminIds = (adminRoles ?? []).map((r) => r.user_id).filter(Boolean);
      if (adminIds.length > 0) {
        query = query.not("id", "in", `(${adminIds.join(",")})`);
      }
    }

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to);

    if (error) throw new Error(error.message);

    const { data: roles } = await admin.from("user_roles").select("user_id, role");

    const members = (data ?? []).map((p) => ({
      ...p,
      isAdmin: (roles ?? []).some((r) => r.user_id === p.id && r.role === "admin"),
    }));

    return {
      members,
      totalCount: count ?? 0,
      page,
      pageSize,
      totalPages: Math.ceil((count ?? 0) / pageSize),
    };
  });

export const getMember = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const { data: member, error } = await admin
      .from("profiles")
      .select("id, full_name, email, status, created_at")
      .eq("id", data.id)
      .single();

    if (error || !member) throw new Error("Membro não encontrado.");
    return member;
  });

export const listAllAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const [modules, consultancy, mentorshipInd, mentorship, extra, events] = await Promise.all([
      admin.from("member_module_access").select("member_id, module_id"),
      admin.from("consultancy_access").select("member_id, group_id"),
      admin.from("mentorship_individual_access").select("member_id, group_id"),
      admin.from("mentorship_access").select("member_id, group_id"),
      admin.from("extra_session_access").select("member_id, session_id"),
      admin.from("event_registrations").select("user_id, event_id").eq("status", "registered"),
    ]);

    return {
      modules: modules.data ?? [],
      consultancy: consultancy.data ?? [],
      mentorship_individual: mentorshipInd.data ?? [],
      mentorship: mentorship.data ?? [],
      extra_session: extra.data ?? [],
      events: (events.data || []).map((e: any) => ({ member_id: e.user_id, event_id: e.event_id })),
    };
  });

// ---- Content attachments (materiais da aula) ----
const attachmentInput = z.object({
  id: z.string().uuid().optional(),
  content_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  drive_url: z.string().trim().url().max(2000),
  kind: z.enum(["pdf", "presentation", "document", "image", "other"]).default("document"),
  allow_download: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
});

export const upsertAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => attachmentInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    // Structural validation
    const { data: content } = await admin.from("contents").select("id").eq("id", data.content_id).single();
    if (!content) throw new Error("Aula de destino não encontrada na Área Principal.");

    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      content_id: data.content_id,
      title: data.title,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      kind: data.kind,
      allow_download: data.allow_download,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("content_attachments").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("content_attachments").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("content_attachments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Banners ----
const bannerInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().max(200).default(""),
  image_url: z.string().trim().url().max(2000),
  link_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  active: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
  placement: z.enum(["home", "module"]).default("home"),
});

export const upsertBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => bannerInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const payload = {
      title: data.title,
      image_url: data.image_url,
      link_url: data.link_url || null,
      active: data.active,
      position: data.position,
      placement: data.placement,
    };
    if (data.id) {
      const { error } = await admin.from("banners").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("banners").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("banners").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Extra Sessions CRUD ----
const extraSessionInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(""),
  cover_image_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertExtraSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => extraSessionInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const payload = {
      title: data.title,
      description: data.description,
      cover_image_url: data.cover_image_url || null,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("extra_sessions").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("extra_sessions").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteExtraSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("extra_sessions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Extra Session Contents CRUD ----
const extraContentInput = z.object({
  id: z.string().uuid().optional(),
  session_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  description: z
    .string()
    .trim()
    .max(4000)
    .default("")
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  drive_url: z.string().trim().url().max(2000),
  content_type: z.string(),
  duration_text: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_url: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_note: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  allow_download: z.boolean().default(true),
  status: z.enum(["published", "hidden"]).default("published"),
  thumbnail_url: z
    .string()
    .trim()
    .url()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  position: z.number().int().min(0).default(0),
});

export const upsertExtraContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = extraContentInput.parse(d);
    // Validation to ensure it belongs to 'extra_sessions' table
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    // Structural validation
    const { data: session } = await admin.from("extra_sessions").select("id").eq("id", data.session_id).single();
    if (!session) throw new Error("Sessão de destino não encontrada na seção Sessão Extraordinária.");

    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      session_id: data.session_id,
      title: data.title,
      description: data.description,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      content_type: data.content_type,
      duration_text: data.duration_text || null,
      movie_url: data.movie_url || null,
      movie_title: data.movie_title || null,
      movie_note: data.movie_note || null,
      allow_download: data.allow_download,
      status: data.status,
      thumbnail_url: data.thumbnail_url || null,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("extra_session_contents").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("extra_session_contents").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteExtraContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("extra_session_contents").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Extra Session Attachments CRUD ----
const extraAttachmentInput = z.object({
  id: z.string().uuid().optional(),
  content_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  drive_url: z.string().trim().url().max(2000),
  kind: z.string().default("document"),
  allow_download: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
});

export const upsertExtraAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => extraAttachmentInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      content_id: data.content_id,
      title: data.title,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      kind: data.kind,
      allow_download: data.allow_download,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("extra_session_attachments").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("extra_session_attachments").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteExtraAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("extra_session_attachments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Mentorship CRUD ----
const mentorshipGroupInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(""),
  cover_image_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertMentorshipGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => mentorshipGroupInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const payload = {
      title: data.title,
      description: data.description,
      cover_image_url: data.cover_image_url || null,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("mentorship_groups").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("mentorship_groups").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteMentorshipGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("mentorship_groups").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const mentorshipContentInput = z.object({
  id: z.string().uuid().optional(),
  group_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  description: z
    .string()
    .trim()
    .max(4000)
    .default("")
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  drive_url: z.string().trim().url().max(2000),
  content_type: z.string(),
  duration_text: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_url: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_note: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  allow_download: z.boolean().default(true),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertMentorshipContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = mentorshipContentInput.parse(d);
    // Validation to ensure it belongs to 'mentorship_groups' table
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    // Structural validation
    const { data: group } = await admin.from("mentorship_groups").select("id").eq("id", data.group_id).single();
    if (!group) throw new Error("Grupo de destino não encontrado na seção Mentoria em Grupo.");

    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      group_id: data.group_id,
      title: data.title,
      description: data.description,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      content_type: data.content_type,
      duration_text: data.duration_text || null,
      movie_url: data.movie_url || null,
      movie_title: data.movie_title || null,
      movie_note: data.movie_note || null,
      allow_download: data.allow_download,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("mentorship_contents").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("mentorship_contents").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteMentorshipContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("mentorship_contents").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const mentorshipAttachmentInput = z.object({
  id: z.string().uuid().optional(),
  content_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  drive_url: z.string().trim().url().max(2000),
  kind: z.string().default("document"),
  allow_download: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
});

export const upsertMentorshipAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => mentorshipAttachmentInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      content_id: data.content_id,
      title: data.title,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      kind: data.kind,
      allow_download: data.allow_download,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("mentorship_attachments").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("mentorship_attachments").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteMentorshipAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("mentorship_attachments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Consultancy CRUD ----
const consultancyGroupInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(""),
  cover_image_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
  price: z.string().optional().or(z.literal("")),
  duration: z.string().optional().or(z.literal("")),
  instructor: z.string().optional().or(z.literal("")),
});

export const upsertConsultancyGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => consultancyGroupInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const payload = {
      title: data.title,
      description: data.description,
      cover_image_url: data.cover_image_url || null,
      status: data.status,
      position: data.position,
      price: data.price || null,
      duration: data.duration || null,
      instructor: data.instructor || null,
    };
    if (data.id) {
      const { error } = await admin
        .from("consultancy_groups" as any)
        .update(payload as any)
        .eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin
      .from("consultancy_groups" as any)
      .insert(payload as any)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: (row as any).id };
  });

export const deleteConsultancyGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin
      .from("consultancy_groups" as any)
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const consultancyContentInput = z.object({
  id: z.string().uuid().optional(),
  group_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  description: z
    .string()
    .trim()
    .max(4000)
    .default("")
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  drive_url: z.string().trim().url().max(2000),
  content_type: z.string(),
  duration_text: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_url: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_note: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  allow_download: z.boolean().default(true),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertConsultancyContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = consultancyContentInput.parse(d);
    // Validation to ensure it belongs to 'consultancy_groups' table
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const { data: group } = await admin
      .from("consultancy_groups" as any)
      .select("id")
      .eq("id", data.group_id)
      .single();
    if (!group) throw new Error("Grupo de destino não encontrado na seção Consultoria.");

    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      group_id: data.group_id,
      title: data.title,
      description: data.description,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      content_type: data.content_type,
      duration_text: data.duration_text || null,
      movie_url: data.movie_url || null,
      movie_title: data.movie_title || null,
      movie_note: data.movie_note || null,
      allow_download: data.allow_download,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin
        .from("consultancy_contents" as any)
        .update(payload as any)
        .eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin
      .from("consultancy_contents" as any)
      .insert(payload as any)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: (row as any).id };
  });

export const deleteConsultancyContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin
      .from("consultancy_contents" as any)
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const consultancyAttachmentInput = z.object({
  id: z.string().uuid().optional(),
  content_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  drive_url: z.string().trim().url().max(2000),
  kind: z.string().default("document"),
  allow_download: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
});

export const upsertConsultancyAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => consultancyAttachmentInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");

    const payload = {
      content_id: data.content_id,
      title: data.title,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      kind: data.kind,
      allow_download: data.allow_download,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin
        .from("consultancy_attachments" as any)
        .update(payload as any)
        .eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin
      .from("consultancy_attachments" as any)
      .insert(payload as any)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: (row as any).id };
  });

export const deleteConsultancyAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin
      .from("consultancy_attachments" as any)
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---- Mentorship Individual CRUD ----
const mentorshipIndividualGroupInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(""),
  cover_image_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
  price: z.string().optional().or(z.literal("")),
  duration: z.string().optional().or(z.literal("")),
  instructor: z.string().optional().or(z.literal("")),
});

export const upsertMentorshipIndividualGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => mentorshipIndividualGroupInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const payload = {
      title: data.title,
      description: data.description,
      cover_image_url: data.cover_image_url || null,
      status: data.status,
      position: data.position,
      price: data.price || null,
      duration: data.duration || null,
      instructor: data.instructor || null,
    };
    if (data.id) {
      const { error } = await admin.from("mentorship_individual_groups").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin.from("mentorship_individual_groups").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteMentorshipIndividualGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("mentorship_individual_groups").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const mentorshipIndividualContentInput = z.object({
  id: z.string().uuid().optional(),
  group_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  description: z
    .string()
    .trim()
    .max(4000)
    .default("")
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  drive_url: z.string().trim().url().max(2000),
  content_type: z.string(),
  duration_text: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_url: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  movie_note: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  allow_download: z.boolean().default(true),
  status: z.enum(["published", "hidden"]).default("published"),
  position: z.number().int().min(0).default(0),
});

export const upsertMentorshipIndividualContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => mentorshipIndividualContentInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const { data: group } = await admin
      .from("mentorship_individual_groups")
      .select("id")
      .eq("id", data.group_id)
      .single();
    if (!group) throw new Error("Grupo de destino não encontrado na seção Mentoria Individual.");

    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");
    const payload = {
      group_id: data.group_id,
      title: data.title,
      description: data.description,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      content_type: data.content_type,
      duration_text: data.duration_text || null,
      movie_url: data.movie_url || null,
      movie_title: data.movie_title || null,
      movie_note: data.movie_note || null,
      allow_download: data.allow_download,
      status: data.status,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("mentorship_individual_contents").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin
      .from("mentorship_individual_contents")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteMentorshipIndividualContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("mentorship_individual_contents").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const mentorshipIndividualAttachmentInput = z.object({
  id: z.string().uuid().optional(),
  content_id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  drive_url: z.string().trim().url().max(2000),
  kind: z.string().default("document"),
  allow_download: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
});

export const upsertMentorshipIndividualAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => mentorshipIndividualAttachmentInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const links = processDriveUrl(data.drive_url);
    if (!links) throw new Error("Link do Google Drive inválido.");

    const payload = {
      content_id: data.content_id,
      title: data.title,
      drive_url: data.drive_url,
      drive_file_id: links.fileId,
      preview_url: links.previewUrl,
      download_url: links.downloadUrl,
      kind: data.kind,
      allow_download: data.allow_download,
      position: data.position,
    };
    if (data.id) {
      const { error } = await admin.from("mentorship_individual_attachments").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await admin
      .from("mentorship_individual_attachments")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id };
  });

export const deleteMentorshipIndividualAttachment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);
    const { error } = await admin.from("mentorship_individual_attachments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getAdminDashboardSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const admin = await getAdmin();
    await assertAdmin(admin, context.userId);

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      membersTotal,
      membersActive,
      membersBlocked,
      membersNew30,
      contentsPublished,
      contentsDraft,
      blockedEvents,
      draftContents,
      blockedAliados,
      recentMembers,
      recentRegistrations,
      upcomingEvents,
      sociedadeStats,
      sessaoStats,
      consultoriaStats,
      mentoriaGrupoStats,
      mentoriaIndividualStats,
      eventStats,
      newMembersDaily,
      ambassadorConfig,
    ] = await Promise.all([
      // Member Stats
      admin.from("profiles").select("*", { count: "exact", head: true }),
      admin.from("profiles").select("*", { count: "exact", head: true }).eq("status", "active"),
      admin.from("profiles").select("*", { count: "exact", head: true }).eq("status", "blocked"),
      admin.from("profiles").select("*", { count: "exact", head: true }).gt("created_at", thirtyDaysAgo),

      // Content Stats
      admin.from("contents").select("*", { count: "exact", head: true }).eq("status", "published"),
      admin.from("contents").select("*", { count: "exact", head: true }).eq("status", "hidden"),

      // Attention
      admin
        .from("power_events")
        .select("*", { count: "exact", head: true })
        .eq("status", "blocked")
        .is("deleted_at", null),
      admin.from("contents").select("*", { count: "exact", head: true }).eq("status", "hidden"),
      admin.from("directory_profiles").select("*", { count: "exact", head: true }).eq("status", "blocked"),

      // Recent Activity
      admin.from("profiles").select("id, full_name, created_at").order("created_at", { ascending: false }).limit(5),
      admin
        .from("event_registrations")
        .select("id, created_at, profile:profiles(full_name), event:power_events(title)")
        .order("created_at", { ascending: false })
        .limit(5),

      // Upcoming Events
      admin
        .from("power_events")
        .select("id, title, event_date, participant_limit, event_registrations(count)")
        .is("deleted_at", null)
        .gte("event_date", now.toISOString())
        .order("event_date", { ascending: true })
        .limit(3),

      // Areas Resumo
      admin.from("modules").select("id", { count: "exact", head: true }),
      admin.from("extra_sessions").select("id", { count: "exact", head: true }),
      admin.from("consultancy_groups").select("id", { count: "exact", head: true }),
      admin.from("mentorship_groups").select("id", { count: "exact", head: true }),
      admin.from("mentorship_individual_groups").select("id", { count: "exact", head: true }),
      admin.from("power_events").select("id", { count: "exact", head: true }).is("deleted_at", null),

      // New Members daily for chart
      admin.rpc("get_daily_new_members_count", { days_limit: 30 }),

      // New Ambassador settings
      admin.from("ambassador_module_settings").select("status, external_url").maybeSingle(),
    ]);

    const ambassadorSummary = {
      active: ambassadorConfig.data?.status === "active",
      hasUrl: !!ambassadorConfig.data?.external_url,
    };

    return {
      members: {
        total: membersTotal.count || 0,
        active: membersActive.count || 0,
        blocked: membersBlocked.count || 0,
        newLast30Days: membersNew30.count || 0,
      },
      contents: {
        published: contentsPublished.count || 0,
        draft: contentsDraft.count || 0,
      },
      attention: {
        blockedEvents: blockedEvents.count || 0,
        draftContents: draftContents.count || 0,
        blockedAliados: blockedAliados.count || 0,
      },
      recentActivity: [
        ...(recentMembers.data || []).map((m) => ({ type: "member", name: m.full_name, date: m.created_at })),
        ...(recentRegistrations.data || []).map((r: any) => ({
          type: "event",
          name: `${r.profile?.full_name} em ${r.event?.title}`,
          date: r.created_at,
        })),
      ]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 8),

      upcomingEvents: (upcomingEvents.data || []).map((e: any) => ({
        id: e.id,
        title: e.title,
        date: e.event_date,
        registrants: e.event_registrations?.[0]?.count || 0,
        limit: e.participant_limit,
      })),
      areas: {
        sociedade: { modules: sociedadeStats.count || 0, contents: contentsPublished.count || 0 },
        sessao: sessaoStats.count || 0,
        consultoria: consultoriaStats.count || 0,
        mentoriaGrupo: mentoriaGrupoStats.count || 0,
        mentoriaIndividual: mentoriaIndividualStats.count || 0,
        eventos: eventStats.count || 0,
      },
      ambassadorSummary,
      chartData: newMembersDaily.data || [],
    };
  });

// ---- Platform Settings ----

const platformSettingsInput = z.object({
  platform_name: z.string().trim().min(1).max(200),
  platform_short_name: z.string().trim().min(1).max(100),
  sidebar_name: z.string().trim().min(1).max(200),
  logo_url: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || val.startsWith("https://") || val.startsWith("storage://platform-branding/"), {
      message: "A URL deve ser segura (https://) ou pertencer ao bucket de branding.",
    }),
  favicon_url: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || val.startsWith("https://") || val.startsWith("storage://platform-branding/"), {
      message: "A URL deve ser segura (https://) ou pertencer ao bucket de branding.",
    }),
  primary_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#c9a84c"),
  secondary_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#1a1a1a"),
  accent_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#f0d78c"),
  background_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#0d0d0d"),
  surface_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#1a1a1a"),
  text_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#f5f0e0"),
  muted_text_color: z
    .string()
    .trim()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
    .default("#b8b8b8"),
  login_title: z.string().trim().min(1).max(200),
  login_subtitle: z.string().trim().min(1).max(400),
  support_email: z.string().trim().email().optional().or(z.literal("")),
  website_url: z.string().trim().url().optional().or(z.literal("")),
  copyright_text: z.string().trim().min(1).max(500),
  nav_inicio_label: z.string().trim().min(1).max(80).optional(),
  nav_modulo_principal_label: z.string().trim().min(1).max(80).optional(),
  nav_sessao_especial_label: z.string().trim().min(1).max(80).optional(),
  nav_parceiros_label: z.string().trim().min(1).max(80).optional(),
  nav_consultoria_label: z.string().trim().min(1).max(80).optional(),
  nav_mentoria_grupo_label: z.string().trim().min(1).max(80).optional(),
  nav_mentoria_individual_label: z.string().trim().min(1).max(80).optional(),
  nav_eventos_label: z.string().trim().min(1).max(80).optional(),
  nav_afiliados_label: z.string().trim().min(1).max(80).optional(),
  nav_aulas_materiais_label: z.string().trim().min(1).max(80).optional(),
  nav_admin_label: z.string().trim().min(1).max(80).optional(),
  nav_modulo_principal_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_sessao_especial_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_parceiros_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_consultoria_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_mentoria_grupo_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_mentoria_individual_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_eventos_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_afiliados_subtitle: z.string().trim().min(1).max(300).optional(),
  nav_aulas_materiais_subtitle: z.string().trim().min(1).max(300).optional(),
});

export const getPlatformSettings = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const admin = await getAdmin();
    const { data, error } = await admin
      .from("platform_settings" as any)
      .select("*")
      .eq("id", true)
      .maybeSingle();
    if (error) {
      console.error("[Platform Settings] Error fetching:", error);
      return null;
    }
    return data;
  } catch (e) {
    console.error("[Platform Settings] Critical error in handler:", e);
    return null;
  }
});

export const updatePlatformSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => platformSettingsInput.parse(d))
  .handler(async ({ data, context }) => {
    const admin = await getAdmin();
    await assertDeveloper(admin, context.userId);

    const { error } = await admin
      .from("platform_settings" as any)
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", true);

    if (error) throw new Error(error.message);
    return { ok: true };
  });
