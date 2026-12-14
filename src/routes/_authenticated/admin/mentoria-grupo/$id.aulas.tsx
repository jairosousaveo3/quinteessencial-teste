import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/mentoria-grupo/$id/aulas")({
  ssr: false,
  component: () => <Outlet />,
});
