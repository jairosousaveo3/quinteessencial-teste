import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { processDriveUrl } from "@/lib/drive";

async function getAdmin() {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return supabaseAdmin;
}

async function assertAdmin(supabase: any, userId: string) {
    const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
    if (error || !data) throw new Error("Acesso restrito ao administrador.");
}

// ---- Mentoria Individual (Catalog Style) ----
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
    description: z.string().trim().max(4000).default(""),
    drive_url: z.string().trim().url().max(2000),
    content_type: z.string(),
    duration_text: z.string().trim().max(40).optional().or(z.literal("")),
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
            allow_download: data.allow_download,
            status: data.status,
            position: data.position,
        };
        if (data.id) {
            const { error } = await admin.from("mentorship_individual_contents").update(payload).eq("id", data.id);
            if (error) throw new Error(error.message);
            return { ok: true, id: data.id };
        }
        const { data: row, error } = await admin.from("mentorship_individual_contents").insert(payload).select("id").single();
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
    kind: z.enum(["pdf", "presentation", "document", "image", "other"]).default("document"),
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
        const { data: row, error } = await admin.from("mentorship_individual_attachments").insert(payload).select("id").single();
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
