import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/membros")({
  ssr: false,
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Membros — Admin" }] }),
});
