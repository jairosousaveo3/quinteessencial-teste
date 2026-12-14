import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_progress",
  title: "List my lesson progress",
  description: "List the signed-in member's lesson progress records, most recently seen first.",
  inputSchema: {
    module_id: z.string().uuid().optional().describe("Optional module id to filter progress by."),
    limit: z.number().int().min(1).max(200).optional().describe("Maximum records to return (default 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ module_id, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("content_progress")
      .select("id, module_id, content_id, status, position_seconds, completed_at, last_seen_at")
      .order("last_seen_at", { ascending: false })
      .limit(limit ?? 50);

    if (module_id) query = query.eq("module_id", module_id);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { progress: data ?? [] },
    };
  },
});
