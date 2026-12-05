import { requireAdmin } from "@/lib/session";
import { AppShell } from "@/components/shell/AppShell";
import { AccountFooter } from "@/components/shell/AccountFooter";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireAdmin();
  return (
    <AppShell
      label="Admin"
      home="/admin"
      nav={[
        { href: "/admin?tab=overview", label: "Overview", icon: "overview" },
        { href: "/admin?tab=users", label: "Users", icon: "users" },
        { href: "/admin?tab=teachers", label: "Teachers", icon: "classes" },
        { href: "/admin?tab=materials", label: "Materials", icon: "materials" },
        { href: "/admin/curriculum", label: "Curriculum", icon: "curricula" },
      ]}
      sidebarFooter={<AccountFooter name={s.email ?? "Admin"} detail="Founder admin" />}
    >
      {children}
    </AppShell>
  );
}
