import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/mentoria-individual")({
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Mentoria Individual" }] }),
});



