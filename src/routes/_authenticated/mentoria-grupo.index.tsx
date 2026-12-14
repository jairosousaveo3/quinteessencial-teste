import { createFileRoute } from "@tanstack/react-router";
import { MentorshipGroupMember } from "@/components/mentorship-group-member";
import { Route as AuthRoute } from "./route";

export const Route = createFileRoute("/_authenticated/mentoria-grupo/")({
  ssr: false,
  component: () => {
    const ctx = AuthRoute.useRouteContext();
    return <MentorshipGroupMember userId={ctx.userId} />;
  },
});
