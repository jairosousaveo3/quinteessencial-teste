import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_module_lessons",
  title: "List lessons in a module",
  description: "List the lessons/contents of one module that the signed-in member can access.",
  inputSchema: {
    module_id: z.string().uuid().describe("The module id returned by list_modules."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ module_id }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("contents")
      .select("id, title, description, content_type, duration_text, status, position, module_id")
      .eq("module_id", module_id)
      .order("position", { ascending: true });

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { lessons: data ?? [] },
    };
  },
});
