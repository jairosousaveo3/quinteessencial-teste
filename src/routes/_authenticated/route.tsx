import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface AuthContext {
  userId: string;
  isAdmin: boolean;
  roles: { role: string }[];
  profile: { id: string; full_name: string; email: string; status: "active" | "blocked" };
}

export const authContextQuery = (userId: string) =>
  queryOptions({
    queryKey: ["auth-context", userId],
    queryFn: async () => {
      // console.time(`authContextQuery:${userId}`);
      const [profileResult, rolesResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, status")
          .eq("id", userId)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId),
      ]);
      // console.timeEnd(`authContextQuery:${userId}`);

      if (profileResult.error) throw profileResult.error;
      if (rolesResult.error) throw rolesResult.error;
      if (!profileResult.data) throw new Error("Perfil não encontrado");

      return {
        profile: profileResult.data,
        roles: rolesResult.data || [],
        isAdmin: (rolesResult.data || []).some((r) => r.role === "admin"),
      };
    },
    staleTime: 120000, // 2 minutes
    gcTime: 300000, // 5 minutes
    retry: 1,
  });

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location, context }): Promise<AuthContext> => {
    // console.time("beforeLoad:auth");
    // Use getSession for fast client-side navigation
    const { data: sessionData } = await supabase.auth.getSession();
    let user = sessionData.session?.user;

    // If no session in memory, double check with getUser (network call)
    if (!user) {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        // console.timeEnd("beforeLoad:auth");
        throw redirect({ to: "/auth" });
      }
      user = data.user;
    }
    // console.timeEnd("beforeLoad:auth");

    const userId = user.id;

    try {
      // console.time("beforeLoad:data");
      const authData = await context.queryClient.ensureQueryData(
        authContextQuery(userId)
      );
      // console.timeEnd("beforeLoad:data");

      if (!authData || !authData.profile) {
        throw new Error("Perfil não encontrado");
      }

      if (authData.profile.status === "blocked") {
        throw redirect({ to: "/bloqueado" });
      }

      return {
        userId,
        isAdmin: authData.isAdmin,
        roles: authData.roles,
        profile: authData.profile as AuthContext["profile"],
      };
    } catch (error) {
      if (error instanceof Error && (error as any).status === 307) throw error; // Handle redirects
      console.error("Auth context error:", error);
      throw redirect({ to: "/auth" });
    }
  },
  component: () => <Outlet />,
});