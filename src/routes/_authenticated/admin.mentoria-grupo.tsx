import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/mentoria-grupo")({
  ssr: false,
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Admin — Mentoria em Grupo" }] }),
});
