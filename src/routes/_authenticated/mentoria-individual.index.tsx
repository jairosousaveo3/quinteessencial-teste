import { createFileRoute } from "@tanstack/react-router";
import { MentorshipIndividualMember } from "@/components/mentorship-individual-member";
import { Route as AuthRoute } from "./route";

export const Route = createFileRoute("/_authenticated/mentoria-individual/")({
  component: () => {
    const ctx = AuthRoute.useRouteContext();
    return <MentorshipIndividualMember userId={ctx.userId} />;
  },
});
