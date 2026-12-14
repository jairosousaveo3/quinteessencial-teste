import { supabase } from "@/integrations/supabase/client";

export type ProgressStatus = "in_progress" | "completed";

export interface ContentProgress {
  content_id: string;
  module_id: string;
  status: ProgressStatus;
  position_seconds: number;
  last_seen_at: string;
  completed_at: string | null;
}

export interface ExtraSessionProgress {
  content_id: string;
  session_id: string;
  status: ProgressStatus;
  position_seconds: number;
  last_seen_at: string;
  completed_at: string | null;
}

export async function upsertProgress(input: {
  userId: string;
  contentId: string;
  moduleId: string;
  status: ProgressStatus;
  positionSeconds?: number;
}) {
  const row = {
    user_id: input.userId,
    content_id: input.contentId,
    module_id: input.moduleId,
    status: input.status,
    position_seconds: input.positionSeconds ?? 0,
    last_seen_at: new Date().toISOString(),
    completed_at: input.status === "completed" ? new Date().toISOString() : null,
  };
  const { error } = await supabase
    .from("content_progress")
    .upsert(row, { onConflict: "user_id,content_id" });
  if (error) throw new Error(error.message);
}

export async function fetchAllProgress(userId: string): Promise<ContentProgress[]> {
  const { data, error } = await supabase
    .from("content_progress")
    .select("content_id, module_id, status, position_seconds, last_seen_at, completed_at")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return (data ?? []) as ContentProgress[];
}

export async function upsertExtraSessionProgress(input: {
  userId: string;
  contentId: string;
  sessionId: string;
  status: ProgressStatus;
  positionSeconds?: number;
}) {
  const { error } = await supabase.from("extra_session_progress").upsert({
    user_id: input.userId,
    content_id: input.contentId,
    session_id: input.sessionId,
    status: input.status,
    position_seconds: input.positionSeconds ?? 0,
    last_seen_at: new Date().toISOString(),
    completed_at: input.status === "completed" ? new Date().toISOString() : null,
  }, { onConflict: "user_id,content_id" });
  if (error) throw new Error(error.message);
}

export async function fetchExtraSessionProgress(userId: string): Promise<ExtraSessionProgress[]> {
  const { data, error } = await supabase
    .from("extra_session_progress")
    .select("content_id, session_id, status, position_seconds, last_seen_at, completed_at")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return (data ?? []) as ExtraSessionProgress[];
}

export interface MentorshipProgress {
  content_id: string;
  group_id: string;
  status: ProgressStatus;
  position_seconds: number;
  last_watched_at: string;
  completed_at: string | null;
}

export async function upsertMentorshipProgress(input: {
  userId: string;
  contentId: string;
  groupId: string;
  status: ProgressStatus;
  positionSeconds?: number;
}) {
  const { error } = await supabase.from("mentorship_progress").upsert({
    member_id: input.userId,
    content_id: input.contentId,
    group_id: input.groupId,
    status: input.status,
    position_seconds: input.positionSeconds ?? 0,
    last_watched_at: new Date().toISOString(),
    completed_at: input.status === "completed" ? new Date().toISOString() : null,
  }, { onConflict: "member_id,content_id" });
  if (error) throw new Error(error.message);
}

export async function fetchMentorshipProgress(userId: string): Promise<MentorshipProgress[]> {
  const { data, error } = await supabase
    .from("mentorship_progress")
    .select("content_id, group_id, status, position_seconds, last_watched_at, completed_at")
    .eq("member_id", userId);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as MentorshipProgress[];
}


export interface ConsultancyProgress {
  content_id: string;
  group_id: string;
  status: ProgressStatus;
  position_seconds: number;
  last_seen_at: string;
  completed_at: string | null;
}

export async function upsertConsultancyProgress(input: {
  userId: string;
  contentId: string;
  groupId: string;
  status: ProgressStatus;
  positionSeconds?: number;
}) {
  const { error } = await supabase.from("consultancy_progress" as any).upsert({
    user_id: input.userId,
    content_id: input.contentId,
    group_id: input.groupId,
    status: input.status,
    position_seconds: input.positionSeconds ?? 0,
    last_seen_at: new Date().toISOString(),
    completed_at: input.status === "completed" ? new Date().toISOString() : null,
  }, { onConflict: "user_id,content_id" });
  if (error) throw new Error(error.message);
}

export async function fetchConsultancyProgress(userId: string): Promise<ConsultancyProgress[]> {
  const { data, error } = await supabase
    .from("consultancy_progress" as any)
    .select("content_id, group_id, status, position_seconds, last_seen_at, completed_at")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ConsultancyProgress[];
}

export function computeModuleProgress(
  contentIds: string[],
  progress: (ContentProgress | ExtraSessionProgress | MentorshipProgress | ConsultancyProgress)[],
): { completed: number; total: number; percent: number } {
  const total = contentIds.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };
  const set = new Set(contentIds);
  const completed = progress.filter((p) => set.has(p.content_id) && p.status === "completed").length;
  return { completed, total, percent: Math.round((completed / total) * 100) };
}