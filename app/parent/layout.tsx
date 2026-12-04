import { requireParent } from "@/lib/session";
import { AppShell } from "@/components/shell/AppShell";
import { AccountFooter } from "@/components/shell/AccountFooter";
import { currentPlan } from "@/lib/entitlements";

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const s = await requireParent();
  return (
    <AppShell
      label="Parent"
      home="/parent"
      nav={[
        { href: "/parent", label: "Dashboard", icon: "home", exact: true },
        { href: "/profiles", label: "Profiles", icon: "profiles" },
        { href: "/subscribe", label: "Plan", icon: "plan" },
      ]}
      sidebarFooter={<AccountFooter name={s.account.display_name} detail={`${currentPlan(s.subscription).name} plan`} />}
    >
      {children}
    </AppShell>
  );
}
