import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_modules",
  title: "List modules",
  description: "List the learning modules the signed-in member can access, ordered by position.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).optional().describe("Maximum number of modules to return (default 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("modules")
      .select("id, title, description, status, position")
      .order("position", { ascending: true })
      .limit(limit ?? 50);

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { modules: data ?? [] },
    };
  },
});
