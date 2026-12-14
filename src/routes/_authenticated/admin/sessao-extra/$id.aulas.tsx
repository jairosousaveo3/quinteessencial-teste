import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/sessao-extra/$id/aulas")({
  ssr: false,
  component: () => <Outlet />,
});
