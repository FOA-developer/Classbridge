import { requireTeacher } from "@/lib/session";
import { AppShell } from "@/components/shell/AppShell";
import { AccountFooter } from "@/components/shell/AccountFooter";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const s = await requireTeacher();
  return (
    <AppShell
      label="Teacher"
      home="/teacher"
      nav={[
        { href: "/teacher", label: "Classes", icon: "classes", exact: true },
        { href: "/teacher/curricula/new", label: "Publish", icon: "publish" },
        { href: "/subscribe", label: "School plan", icon: "plan" },
      ]}
      sidebarFooter={<AccountFooter name={s.account.display_name} detail={s.account.school_name ?? "Teacher"} />}
    >
      {children}
    </AppShell>
  );
}
