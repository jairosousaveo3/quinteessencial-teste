import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/banners")({
  ssr: false,
  component: () => <Outlet />,
  head: () => ({ meta: [{ title: "Banners — Admin" }] }),
});
