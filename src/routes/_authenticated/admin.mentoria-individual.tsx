import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/mentoria-individual")({
  ssr: false,
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Admin — Mentoria Individual" }] }),
});
