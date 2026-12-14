import { auth, defineMcp } from "@lovable.dev/mcp-js";

import getMyProfileTool from "./tools/get-my-profile";
import listModulesTool from "./tools/list-modules";
import listModuleLessonsTool from "./tools/list-module-lessons";
import listMyProgressTool from "./tools/list-my-progress";

// The OAuth issuer must be the direct Supabase host (inlined at build time).
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "white-label-base",
  title: "White Label Base",
  version: "0.1.0",
  instructions:
    "Tools for the White Label Base member platform. Use `get_my_profile` for the signed-in member, `list_modules` and `list_module_lessons` to browse course content, and `list_my_progress` to inspect lesson progress. All data is scoped to the signed-in member.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [getMyProfileTool, listModulesTool, listModuleLessonsTool, listMyProgressTool],
});
