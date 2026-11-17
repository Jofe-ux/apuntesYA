import { requireStaff } from "@/lib/auth";
import { AdminShell } from "@/components/AdminNav";

export const metadata = { title: "Panel admin" };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireStaff();
  return <AdminShell isAdmin={me.role === "ADMIN"}>{children}</AdminShell>;
}
