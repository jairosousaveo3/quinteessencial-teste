import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/eventos")({
  ssr: false,
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Admin — Eventos" }] }),
});
