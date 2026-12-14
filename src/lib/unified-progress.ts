import { 
  fetchAllProgress, 
  fetchExtraSessionProgress, 
  fetchMentorshipProgress, 
  fetchConsultancyProgress,
  type ContentProgress,
  type ExtraSessionProgress,
  type MentorshipProgress,
  type ConsultancyProgress
} from "./progress";
import { supabase } from "@/integrations/supabase/client";

export interface UnifiedContentProgress {
  contentId: string;
  parentId: string;
  type: "standard" | "extra" | "mentorship" | "mentorship_individual" | "consultancy";
  status: "in_progress" | "completed";
  positionSeconds: number;
  lastSeenAt: string;
  completedAt: string | null;
}

export async function fetchUnifiedProgress(userId: string): Promise<UnifiedContentProgress[]> {
  const [standard, extra, mentorship, consultancy, { data: individual }] = await Promise.all([
    fetchAllProgress(userId),
    fetchExtraSessionProgress(userId),
    fetchMentorshipProgress(userId),
    fetchConsultancyProgress(userId),
    supabase
      .from("mentorship_individual_progress")
      .select("*")
      .eq("member_id", userId)
  ]);

  const unified: UnifiedContentProgress[] = [];

  standard.forEach((p) => {
    unified.push({
      contentId: p.content_id,
      parentId: p.module_id,
      type: "standard",
      status: p.status,
      positionSeconds: p.position_seconds,
      lastSeenAt: p.last_seen_at,
      completedAt: p.completed_at,
    });
  });

  extra.forEach((p) => {
    unified.push({
      contentId: p.content_id,
      parentId: p.session_id,
      type: "extra",
      status: p.status,
      positionSeconds: p.position_seconds,
      lastSeenAt: p.last_seen_at,
      completedAt: p.completed_at,
    });
  });

  mentorship.forEach((p) => {
    unified.push({
      contentId: p.content_id,
      parentId: p.group_id,
      type: "mentorship",
      status: p.status,
      positionSeconds: p.position_seconds,
      lastSeenAt: p.last_watched_at,
      completedAt: p.completed_at,
    });
  });

  consultancy.forEach((p) => {
    unified.push({
      contentId: p.content_id,
      parentId: p.group_id,
      type: "consultancy",
      status: p.status,
      positionSeconds: p.position_seconds,
      lastSeenAt: p.last_seen_at,
      completedAt: p.completed_at,
    });
  });

  if (individual) {
    individual.forEach((p: any) => {
      unified.push({
        contentId: p.content_id,
        parentId: p.group_id,
        type: "mentorship_individual",
        status: p.status,
        positionSeconds: p.position_seconds || 0,
        lastSeenAt: p.updated_at || new Date().toISOString(),
        completedAt: p.completed_at,
      });
    });
  }

  return unified.sort((a, b) => new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime());
}

